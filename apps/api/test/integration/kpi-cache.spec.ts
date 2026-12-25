import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { RedisService } from '../../src/shared/redis/redis.service';
import { type SyncEntity, SyncEntityUseCase } from '../../src/sync';
import { startSapMock, type TestSapMock } from '../support/sap-mock';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

let sap: TestSapMock;
let app: NestFastifyApplication;

beforeAll(async () => {
  sap = await startSapMock(new Date());
});

afterAll(() => sap.close());

async function start(env: Record<string, string> = {}): Promise<void> {
  app = await startIntegrationApp({ SAP_BASE_URL: sap.baseUrl, KPI_CACHE_SECONDS: '60', ...env });
  await emptyDatabase(app);
  await sync('warehouses');
  await sync('warehouseTasks');
}

afterEach(() => app.close());

const sync = (entity: SyncEntity) => app.get(SyncEntityUseCase).execute({ entity, mode: 'delta' });

/** What the KPI says, and what it would say if it looked into the database. */
async function confirmedTasks() {
  const url = '/api/v1/kpis/throughput?preset=last30Days';
  const response = await app.inject({ method: 'GET', url });
  expect(response.statusCode).toBe(200);
  const { data } = response.json<{ data: { total: number; asOf: string } }>();
  return data;
}

/** Without a sync, so nobody is told about it. A task of last week, because the next sync reads the latest again. */
async function forgetOneTask(): Promise<void> {
  const { client } = app.get(DatabaseContext);
  const lastWeek = new Date(sap.now.getTime() - 7 * 24 * 60 * 60_000);
  const { id } = await client.warehouseTask.findFirstOrThrow({
    where: { status: 'confirmed', confirmedAt: { lt: lastWeek } },
    orderBy: { confirmedAt: 'desc' },
  });
  await client.warehouseTask.delete({ where: { id } });
}

it('keeps an answer until its data is synced again', async () => {
  await start();
  const redis = app.get(RedisService);
  await redis.flushdb();

  const first = await confirmedTasks();
  expect(first.total).toBeGreaterThan(0);
  await forgetOneTask();
  expect(await confirmedTasks()).toEqual(first);

  // The throughput has nothing to do with the storage types.
  await sync('storageTypes');
  expect(await confirmedTasks()).toEqual(first);

  await sync('warehouseTasks');
  const second = await confirmedTasks();
  expect(second.total).toBe(first.total - 1);
  expect(second.asOf > first.asOf).toBe(true);
});

it('keeps no answer for longer than it should, in case that nobody can say that it changed', async () => {
  await start();
  const redis = app.get(RedisService);
  await redis.flushdb();

  await confirmedTasks();

  const [key = ''] = await redis.keys('kpi:*');
  const seconds = await redis.ttl(key);
  expect(seconds).toBeGreaterThan(50);
  expect(seconds).toBeLessThanOrEqual(60);
});

it('answers without Redis, at once and always from the database', async () => {
  await start({ REDIS_URL: 'redis://127.0.0.1:1' });
  const { total } = await confirmedTasks();

  await forgetOneTask();
  const startedAt = performance.now();
  expect((await confirmedTasks()).total).toBe(total - 1);

  // A command to Redis would wait for five seconds.
  expect(performance.now() - startedAt).toBeLessThan(2_000);
});
