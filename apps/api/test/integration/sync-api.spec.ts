import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { Clock } from '../../src/shared/clock/clock';
import { DatabaseContext } from '../../src/shared/database/database-context';
import { RedisService } from '../../src/shared/redis/redis.service';
import { SYNC_ENTITIES } from '../../src/sync';
import { eventually } from '../support/eventually';
import { startSapMock, type TestSapMock } from '../support/sap-mock';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

const NOW = new Date('2026-03-18T12:00:00Z');
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

let app: NestFastifyApplication;
let database: DatabaseContext;

const get = async <T>(url: string) => {
  const response = await app.inject({ method: 'GET', url });
  expect(response.statusCode).toBe(200);
  return response.json<T>();
};

describe('reading', () => {
  const RUN = { adapter: 'mock', mode: 'delta', status: 'succeeded' } as const;

  beforeAll(async () => {
    app = await startIntegrationApp();
    database = app.get(DatabaseContext);
    jest.spyOn(app.get(Clock), 'now').mockImplementation(() => NOW);
  });

  beforeEach(async () => {
    await emptyDatabase(app);
    const row = { contentHash: '', firstSeenAt: NOW, lastSeenAt: NOW };
    await database.client.warehouse.createMany({
      data: [
        { ...row, warehouseCode: 'WH01' },
        { ...row, warehouseCode: 'WH02' },
        { ...row, warehouseCode: 'GONE', deletedAt: NOW },
      ],
    });
  });

  afterAll(() => app.close());

  interface Status {
    data: { entities: { entity: string }[] };
  }

  it('GET /sync/status knows every entity, also before the first run', async () => {
    const { data } = await get<Status>('/api/v1/sync/status');

    expect(data).toMatchObject({
      isEnabled: false,
      isManualTriggerEnabled: false,
      timeZone: 'UTC',
    });
    expect(data.entities.map(({ entity }) => entity)).toEqual(SYNC_ENTITIES);
    expect(data.entities[0]).toEqual({
      entity: 'warehouses',
      health: 'neverSynced',
      isRunning: false,
      lastSuccessAt: null,
      lastAttemptAt: null,
      lagSeconds: null,
      intervalSeconds: 3600,
      recordCount: 2,
      failures: [],
    });
  });

  it('GET /sync/status looks at the latest runs of the warehouses that still exist', async () => {
    const run = (warehouseCode: string | null, minutes: number) => ({
      ...RUN,
      entity: 'warehouseTasks' as const,
      warehouseCode,
      startedAt: ago(minutes),
      finishedAt: ago(minutes),
    });
    await database.client.syncRun.createMany({
      data: [
        run('WH01', 5),
        run('WH01', 3),
        run('WH02', 2),
        {
          ...run('WH02', 1),
          status: 'failed',
          error: 'SAP cannot be reached.',
          errorCode: 'SAP_UNREACHABLE',
        },
        { ...run('WH02', 9), status: 'failed', error: 'An older one.' },
        { ...run('GONE', 1), status: 'failed', error: 'Nobody cares.' },
        { ...run(null, 8), status: 'failed', error: 'Long over.' },
        { ...run('WH01', 0), status: 'running', finishedAt: null },
      ],
    });

    const { data } = await get<Status>('/api/v1/sync/status');

    expect(data.entities.find(({ entity }) => entity === 'warehouseTasks')).toEqual({
      entity: 'warehouseTasks',
      health: 'failed',
      isRunning: true,
      lastSuccessAt: ago(3).toISOString(),
      lastAttemptAt: NOW.toISOString(),
      lagSeconds: 180,
      intervalSeconds: 120,
      recordCount: 0,
      failures: [
        {
          warehouseCode: 'WH02',
          error: 'SAP cannot be reached.',
          errorCode: 'SAP_UNREACHABLE',
        },
      ],
    });
  });

  it('GET /sync/runs has pages and filters, the latest run first', async () => {
    await database.client.syncRun.createMany({
      data: [1, 2, 3, 4, 5].map((minutes) => ({
        ...RUN,
        entity: minutes === 3 ? 'storageBins' : 'warehouseTasks',
        status: minutes === 5 ? 'failed' : 'succeeded',
        warehouseCode: 'WH01',
        startedAt: ago(minutes),
        fetchedCount: minutes,
        storedCount: 1,
      })),
    });
    interface Runs {
      data: { counts: { fetched: number } }[];
      meta: { pagination: object };
    }
    const list = async (query: string) => {
      const { data, meta } = await get<Runs>(`/api/v1/sync/runs?${query}`);
      return { runs: data.map(({ counts }) => counts.fetched), ...meta.pagination };
    };

    expect(await list('pageSize=2')).toMatchObject({ runs: [1, 2], totalItems: 5, totalPages: 3 });
    expect(await list('pageSize=2&page=3')).toMatchObject({ runs: [5] });
    expect(await list('entity=storageBins')).toMatchObject({ runs: [3], totalItems: 1 });
    expect(await list('entity=warehouseTasks&status=succeeded')).toMatchObject({ runs: [1, 2, 4] });

    const { data } = await get<Runs>('/api/v1/sync/runs?status=failed');
    expect(data).toEqual([
      {
        id: expect.any(String) as unknown,
        adapter: 'mock',
        entity: 'warehouseTasks',
        mode: 'delta',
        warehouseCode: 'WH01',
        status: 'failed',
        startedAt: ago(5).toISOString(),
        finishedAt: null,
        durationMs: null,
        error: null,
        errorCode: null,
        counts: { fetched: 5, stored: 1, skipped: 0, deleted: 0 },
      },
    ]);
  });
});

describe('POST /sync/trigger', () => {
  let sap: TestSapMock;

  beforeAll(async () => {
    sap = await startSapMock(new Date());
    const quiet = await startIntegrationApp();
    await emptyDatabase(quiet);
    await quiet.get(RedisService).flushdb();
    await quiet.close();
    app = await startIntegrationApp({ SYNC_ENABLED: 'true', SAP_BASE_URL: sap.baseUrl });
    database = app.get(DatabaseContext);
  });

  afterAll(async () => {
    await app.close();
    await sap.close();
  });

  it('syncs one entity again, completely', async () => {
    const runs = () =>
      database.client.syncRun.findMany({
        where: { entity: 'deliveryOrders', status: 'succeeded' },
        select: { mode: true, warehouseCode: true, storedCount: true },
        orderBy: { id: 'asc' },
      });
    await eventually(async () => {
      expect(await runs()).toHaveLength(2);
    });

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/sync/trigger',
      payload: { entity: 'deliveryOrders', mode: 'full' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      data: { queued: ['deliveryOrders'], alreadyQueued: [] },
    });
    await eventually(async () => {
      expect((await runs()).slice(2)).toEqual([
        { mode: 'full', warehouseCode: 'WH01', storedCount: 0 },
        { mode: 'full', warehouseCode: 'WH02', storedCount: 0 },
      ]);
    });
  });
});
