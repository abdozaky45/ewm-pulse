import { setTimeout as sleep } from 'node:timers/promises';

import { Logger } from '@nestjs/common';
import { Redis } from 'ioredis';

import { eventually } from '../../../test/support/eventually';
import { BullMqQueue } from '../adapters/bullmq.queue';
import { IncompleteJobError, type SyncJob } from '../ports/queue.port';

const RETRY_DELAY_MS = 50;
const TASKS: SyncJob = { entity: 'warehouseTasks', mode: 'delta' };
const BINS: SyncJob = { entity: 'storageBins', mode: 'delta' };
const HOURLY = 60 * 60_000;

let redis: Redis;
let queues: BullMqQueue[] = [];

beforeAll(() => {
  Logger.overrideLogger(false);
  redis = new Redis(process.env.REDIS_URL ?? '');
});

beforeEach(() => redis.flushdb());

afterEach(async () => {
  await Promise.all(queues.map(stop));
  queues = [];
});

afterAll(() => redis.quit());

/** Each one is like an API process of its own. */
function createQueue(redisUrl = process.env.REDIS_URL ?? ''): BullMqQueue {
  const queue = new BullMqQueue(redisUrl, { retryDelayMs: RETRY_DELAY_MS });
  queues.push(queue);
  return queue;
}

async function stop(queue: BullMqQueue): Promise<void> {
  await queue.beforeApplicationShutdown();
  await queue.onApplicationShutdown();
}

/** Remembers its jobs, and can keep each of them busy for a while. */
function recorder(busyForMs = 0) {
  const jobs: SyncJob[] = [];
  let running = 0;
  const it = {
    jobs,
    peak: 0,
    handler: async (job: SyncJob) => {
      jobs.push(job);
      running += 1;
      it.peak = Math.max(it.peak, running);
      await sleep(busyForMs);
      running -= 1;
    },
  };
  return it;
}

it('runs each job at once, and then again and again', async () => {
  const { jobs, handler } = recorder();

  createQueue().start(
    [
      { job: TASKS, everyMs: 200 },
      { job: BINS, everyMs: HOURLY },
    ],
    handler,
  );

  await eventually(() => {
    expect(jobs.filter(({ entity }) => entity === 'warehouseTasks').length).toBeGreaterThan(2);
  });
  expect(jobs.filter(({ entity }) => entity === 'storageBins')).toEqual([BINS]);
});

it('never runs two jobs of an entity at the same time, not even in two processes', async () => {
  const record = recorder(150);
  const { jobs, handler } = record;
  const schedule = [{ job: TASKS, everyMs: 50 }];
  const [first, second] = [createQueue(), createQueue()];
  first.start(schedule, handler);
  second.start(schedule, handler);
  await eventually(() => {
    expect(jobs.length).toBeGreaterThan(0);
  });
  await first.add({ ...TASKS, mode: 'full' });
  await second.add(TASKS);

  await eventually(() => {
    expect(jobs.length).toBeGreaterThan(5);
  });

  expect(record.peak).toBe(1);
});

it('runs jobs of different entities side by side', async () => {
  const record = recorder(300);

  createQueue().start(
    [
      { job: TASKS, everyMs: HOURLY },
      { job: BINS, everyMs: HOURLY },
    ],
    record.handler,
  );

  await eventually(() => {
    expect(record.peak).toBe(2);
  });
});

it('keeps to the schedule when the API restarts', async () => {
  const { jobs, handler } = recorder();
  const schedule = [{ job: TASKS, everyMs: HOURLY }];
  const first = createQueue();
  first.start(schedule, handler);
  await eventually(() => {
    expect(jobs).toHaveLength(1);
  });
  await stop(first);

  createQueue().start(schedule, handler);
  await sleep(500);

  expect(jobs).toHaveLength(1);
});

it('tries a failed job again, with longer and longer pauses, and gives up at last', async () => {
  const times: number[] = [];
  createQueue().start([{ job: TASKS, everyMs: HOURLY }], () => {
    times.push(performance.now());
    return Promise.reject(new Error('boom'));
  });

  await eventually(() => {
    expect(times).toHaveLength(4);
  });
  await sleep(10 * RETRY_DELAY_MS);

  expect(times).toHaveLength(4);
  const [first = 0, second = 0, third = 0, fourth = 0] = times;
  // The random part makes a pause shorter by up to a fifth.
  expect(second - first).toBeGreaterThan(0.8 * RETRY_DELAY_MS);
  expect(third - second).toBeGreaterThan(0.8 * 2 * RETRY_DELAY_MS);
  expect(fourth - third).toBeGreaterThan(0.8 * 4 * RETRY_DELAY_MS);
});

it('does only what is left when a job has succeeded in part', async () => {
  const jobs: SyncJob[] = [];
  const remaining = { ...TASKS, warehouseCodes: ['WH02'] };
  createQueue().start([{ job: TASKS, everyMs: 1_000 }], (job) => {
    jobs.push(job);
    return jobs.length === 1
      ? Promise.reject(new IncompleteJobError(remaining, new Error('boom')))
      : Promise.resolve();
  });

  await eventually(() => {
    expect(jobs.length).toBeGreaterThan(2);
  });

  // The next one from the schedule is complete again.
  expect(jobs.slice(0, 3)).toEqual([TASKS, remaining, TASKS]);
});

describe('adding a job', () => {
  it('has no effect while the same one is waiting or running', async () => {
    const { jobs, handler } = recorder(300);
    const queue = createQueue();
    queue.start([{ job: TASKS, everyMs: HOURLY }], handler);
    await eventually(() => {
      expect(jobs).toHaveLength(1);
    });
    const full: SyncJob = { ...TASKS, mode: 'full' };

    expect(await queue.add(full)).toBe(true);
    expect(await queue.add(full)).toBe(false);
    // Another mode is another job.
    expect(await queue.add(TASKS)).toBe(true);
    await eventually(() => {
      expect(jobs).toEqual([TASKS, full, TASKS]);
    });
    await sleep(500);

    expect(await queue.add(full)).toBe(true);
  });

  it('fails at once when Redis is down', async () => {
    const queue = createQueue('redis://127.0.0.1:1');
    queue.start([{ job: TASKS, everyMs: HOURLY }], () => Promise.resolve());

    await expect(queue.add(TASKS)).rejects.toMatchObject({ code: 'QUEUE_UNAVAILABLE' });
  });
});

describe('stopping', () => {
  it('tells a running job to stop, and does the rest of it after the restart', async () => {
    const queue = createQueue();
    let isRunning = false;
    queue.start([{ job: TASKS, everyMs: HOURLY }], async (_, signal) => {
      isRunning = true;
      await sleep(60_000, undefined, { signal });
    });
    await eventually(() => {
      expect(isRunning).toBe(true);
    });

    const start = performance.now();
    await stop(queue);
    expect(performance.now() - start).toBeLessThan(2_000);

    const { jobs, handler } = recorder();
    createQueue().start([{ job: TASKS, everyMs: HOURLY }], handler);
    await eventually(() => {
      expect(jobs).toEqual([TASKS]);
    });
  });

  it('does not wait for a Redis that is down', async () => {
    const queue = createQueue('redis://127.0.0.1:1');
    queue.start([{ job: TASKS, everyMs: HOURLY }], () => Promise.resolve());
    await sleep(100);

    const start = performance.now();
    await stop(queue);

    expect(performance.now() - start).toBeLessThan(2_000);
  });
});
