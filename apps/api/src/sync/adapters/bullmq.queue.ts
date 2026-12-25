import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

import { type BeforeApplicationShutdown, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { type Job, type JobsOptions, Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';

import { Errors } from '../../shared/errors/errors';
import type { SyncEntity } from '../domain/sync-run';
import { IncompleteJobError, QueuePort, type SyncJob } from '../ports/queue.port';

const ATTEMPTS = 4;
/** How long a run may take to stop. After that, the next one tidies up. */
const STOP_WITHIN_MS = 10_000;

type Schedule = Parameters<QueuePort['start']>[0];
type Handler = Parameters<QueuePort['start']>[1];

/**
 * One queue per entity, because BullMQ limits how many jobs run at once per queue. The limit is kept in Redis, so
 * it also holds when several APIs run.
 */
export class BullMqQueue
  extends QueuePort
  implements BeforeApplicationShutdown, OnApplicationShutdown
{
  private readonly logger = new Logger(BullMqQueue.name);
  private readonly stopping = new AbortController();
  private readonly queues = new Map<SyncEntity, Queue<SyncJob>>();
  private readonly workers: Worker<SyncJob>[] = [];
  private readonly jobOptions: JobsOptions;
  private connection: Redis | undefined;

  /** @param options.retryDelayMs before the second attempt. It doubles each time. */
  constructor(
    private readonly redisUrl: string,
    { retryDelayMs = 10_000 }: { readonly retryDelayMs?: number } = {},
  ) {
    super();
    this.jobOptions = {
      attempts: ATTEMPTS,
      backoff: { type: 'exponential', delay: retryDelayMs, jitter: 0.2 },
      // What happened is in our own table.
      removeOnComplete: true,
      removeOnFail: true,
    };
  }

  start(schedule: Schedule, handler: Handler): void {
    // Not the one of RedisService: its limit on how long a command may take would break the workers, which
    // wait for jobs with a single long command.
    const connection = new Redis(this.redisUrl, { maxRetriesPerRequest: null });
    this.connection = connection;
    connection.on('error', this.report);

    for (const { job } of schedule) {
      const name = `sync-${job.entity}`;
      const queue = new Queue<SyncJob>(name, { connection });
      const worker = new Worker<SyncJob>(name, (it) => this.process(it, handler), { connection });
      queue.on('error', this.report);
      worker.on('error', this.report);
      worker.on('failed', (failed) => {
        if (failed && failed.attemptsMade >= ATTEMPTS) {
          this.logger.warn(`Gave up on ${job.entity} until its next turn`);
        }
      });
      this.queues.set(job.entity, queue);
      this.workers.push(worker);
    }

    // Each time, because Redis may have lost everything. The next turn stays the same if it is known already.
    connection.on('ready', () => {
      this.register(schedule).catch(this.report);
    });
  }

  async add(job: SyncJob): Promise<boolean> {
    const queue = this.queues.get(job.entity);
    // Without this check, the job would wait in memory for as long as Redis is down.
    if (!queue || this.connection?.status !== 'ready') {
      throw Errors.unavailable('The queue cannot be reached. Try again later.', {
        code: 'QUEUE_UNAVAILABLE',
      });
    }
    const jobId = randomUUID();
    const queued = await queue.add(job.entity, job, {
      ...this.jobOptions,
      jobId,
      deduplication: { id: job.mode },
    });
    // Otherwise it is the ID of the one that was there before.
    return queued.id === jobId;
  }

  /** Runs before the database closes. */
  async beforeApplicationShutdown(): Promise<void> {
    this.stopping.abort(Errors.unavailable('The API is stopping.', { code: 'SYNC_INTERRUPTED' }));
    const isConnected = this.connection?.status === 'ready';
    await Promise.race([
      Promise.all(this.workers.map((worker) => worker.close(!isConnected))),
      sleep(STOP_WITHIN_MS, undefined, { ref: false }),
    ]);
  }

  /** Runs after the HTTP server has closed, so nobody can add a job any more. */
  async onApplicationShutdown(): Promise<void> {
    if (this.connection?.status === 'ready') {
      await Promise.all([...this.queues.values()].map((queue) => queue.close()));
    }
    this.connection?.disconnect();
  }

  private async register(schedule: Schedule): Promise<void> {
    for (const { job, everyMs } of schedule) {
      const queue = this.queues.get(job.entity);
      await queue?.setGlobalConcurrency(1);
      await queue?.upsertJobScheduler(
        'schedule',
        { every: everyMs },
        { name: job.entity, data: job, opts: this.jobOptions },
      );
    }
  }

  private async process(job: Job<SyncJob>, handler: Handler): Promise<void> {
    try {
      await handler(job.data, this.stopping.signal);
    } catch (error) {
      if (error instanceof IncompleteJobError) {
        await job.updateData(error.remaining);
      }
      throw error;
    }
  }

  private readonly report = (error: Error): void => {
    // While Redis is down, every connection complains again and again. RedisService says it once.
    if (this.connection?.status === 'ready' && !this.stopping.signal.aborted) {
      this.logger.warn({ msg: 'The queue has a problem', err: error });
    }
  };
}
