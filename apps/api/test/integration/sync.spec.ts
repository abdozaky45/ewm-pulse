import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { SapEwmPort, type WarehouseTask } from '../../src/ewm';
import { Clock } from '../../src/shared/clock/clock';
import { DatabaseContext } from '../../src/shared/database/database-context';
import { SYNC_ENTITIES, type SyncEntity, SyncEntityUseCase } from '../../src/sync';
import { collect } from '../support/collect';
import { startSapMock, type TestSapMock } from '../support/sap-mock';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';
import { differences, sapRecords, storedRecords } from './support/stored-records';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const START = new Date('2026-03-18T11:00:00Z');

let sap: TestSapMock;
let app: NestFastifyApplication;
let database: DatabaseContext;

beforeAll(async () => {
  sap = await startSapMock(START);
  app = await startIntegrationApp({ SAP_BASE_URL: sap.baseUrl, SYNC_STOCK_RETENTION_DAYS: '2' });
  database = app.get(DatabaseContext);
  jest.spyOn(app.get(Clock), 'now').mockImplementation(() => sap.now);
});

beforeEach(async () => {
  sap.now = START;
  sap.intercept = undefined;
  await emptyDatabase(app);
});

afterAll(async () => {
  await app.close();
  await sap.close();
});

const pass = (ms: number) => {
  sap.now = new Date(sap.now.getTime() + ms);
};
const sync = (entity: SyncEntity, mode: 'full' | 'delta' = 'delta') =>
  app.get(SyncEntityUseCase).execute({ entity, mode });

/** The latest run of each warehouse, added up. */
async function lastCounts(entity: SyncEntity) {
  const { _sum: sum } = await database.client.syncRun.aggregate({
    where: { entity, startedAt: sap.now, status: 'succeeded' },
    _sum: { fetchedCount: true, storedCount: true, skippedCount: true, deletedCount: true },
  });
  return {
    fetched: sum.fetchedCount ?? 0,
    stored: sum.storedCount ?? 0,
    skipped: sum.skippedCount ?? 0,
    deleted: sum.deletedCount ?? 0,
  };
}

async function expectSameAsSap(entity: SyncEntity): Promise<void> {
  const [stored, expected] = await Promise.all([
    storedRecords(database, entity),
    sapRecords(app.get(SapEwmPort), entity),
  ]);
  expect(expected.length).toBeGreaterThan(0);
  expect(differences(stored, expected)).toEqual({ surplus: 0, onlyStored: [], onlyInSap: [] });
}

const watermarks = () =>
  database.client.syncWatermark.findMany({
    orderBy: [{ entity: 'asc' }, { warehouseCode: 'asc' }],
  });

describe.each(SYNC_ENTITIES)('%s', (entity) => {
  it('stores everything the first time, and nothing twice', async () => {
    await sync(entity);

    await expectSameAsSap(entity);
    const first = await lastCounts(entity);
    expect(first).toMatchObject({ stored: first.fetched, skipped: 0, deleted: 0 });

    pass(1);
    await sync(entity, 'full');

    await expectSameAsSap(entity);
    expect(await lastCounts(entity)).toEqual({
      fetched: first.fetched,
      stored: 0,
      skipped: first.fetched,
      deleted: 0,
    });
  });
});

describe.each(['warehouseOrders', 'warehouseTasks', 'deliveryOrders'] as const)(
  'the changes of %s',
  (entity) => {
    it('are all found by reading only a few records', async () => {
      await sync(entity);
      const { fetched: all } = await lastCounts(entity);

      let stored = 0;
      for (let run = 0; run < 6; run += 1) {
        pass(30 * MINUTE);
        await sync(entity);
        const counts = await lastCounts(entity);
        expect(counts.fetched).toBeLessThan(all / 10);
        stored += counts.stored;
      }

      expect(stored).toBeGreaterThan(0);
      await expectSameAsSap(entity);
    });
  },
);

it.each(['warehouseOrders', 'warehouseTasks', 'deliveryOrders'] as const)(
  'notices on Sunday night which %s SAP has deleted',
  async (entity) => {
    const deletions = () => lastCounts(entity).then(({ deleted }) => deleted);
    // The mock forgets its oldest day every midnight.
    await sync(entity);

    sap.now = new Date('2026-03-22T01:59:00Z');
    await sync(entity);
    expect(await deletions()).toBe(0);

    pass(MINUTE);
    await sync(entity);
    expect(await deletions()).toBeGreaterThan(0);
    await expectSameAsSap(entity);

    pass(2 * MINUTE);
    await sync(entity);
    const { mode } = await database.client.syncRun.findFirstOrThrow({ orderBy: { id: 'desc' } });
    expect(mode).toBe('delta');
  },
);

describe('a task that SAP confirms long after its last change', () => {
  let task: WarehouseTask;

  /** Finds one in the future of the mock, during the day, when there is always something newer. */
  beforeAll(async () => {
    sap.now = new Date(START.getTime() + 7 * DAY);
    const tasks = await collect(
      app.get(SapEwmPort).listWarehouseTasks({ warehouseCode: 'WH01', changedSince: START }),
    );
    const found = tasks.find(
      ({ status, changedAt, confirmedAt }) =>
        status === 'confirmed' &&
        confirmedAt !== null &&
        confirmedAt.getTime() - changedAt.getTime() > 30 * MINUTE &&
        confirmedAt.getUTCHours() >= 10 &&
        confirmedAt.getUTCHours() < 16,
    );
    if (!found) {
      throw new Error('The mock has no such task');
    }
    task = found;
  });

  /** Syncs shortly before and shortly after the confirmation. */
  async function syncAroundConfirmation(): Promise<void> {
    const confirmedAt = task.confirmedAt?.getTime() ?? 0;
    sap.now = new Date(confirmedAt - MINUTE);
    await sync('warehouseTasks');
    expect(await stored()).toMatchObject({ status: 'open', confirmedAt: null });

    sap.now = new Date(confirmedAt + MINUTE);
    await sync('warehouseTasks');
    const { mode } = await database.client.syncRun.findFirstOrThrow({ orderBy: { id: 'desc' } });
    expect(mode).toBe('delta');
  }

  const stored = () =>
    database.client.warehouseTask.findUniqueOrThrow({
      where: { warehouseCode_taskNumber: { warehouseCode: 'WH01', taskNumber: task.taskNumber } },
    });

  it('is stored as confirmed', async () => {
    await syncAroundConfirmation();

    expect(await stored()).toMatchObject({ status: 'confirmed', confirmedAt: task.confirmedAt });
  });

  it('would stay open without the second query', async () => {
    let answered = 0;
    sap.intercept = ({ url = '' }, response) => {
      const [, filter = ''] = /filter=([^&]*)/.exec(url) ?? [];
      if (!filter.includes('WhseTaskConfUTCDateTime')) {
        return false;
      }
      answered += 1;
      response.setHeader('content-type', 'application/json').end('{"value":[]}');
      return true;
    };

    await syncAroundConfirmation();

    // One for each warehouse.
    expect(answered).toBe(2);
    expect(await stored()).toMatchObject({ status: 'open', confirmedAt: null });
  });
});

describe('stock', () => {
  it('that is gone is marked as deleted, and stays in the history', async () => {
    await sync('physicalStock');
    const before = await database.client.physicalStock.count();

    pass(8 * 60 * MINUTE);
    await sync('physicalStock');

    await expectSameAsSap('physicalStock');
    const { deleted } = await lastCounts('physicalStock');
    expect(deleted).toBeGreaterThan(0);
    expect(await database.client.physicalStock.count({ where: { deletedAt: sap.now } })).toBe(
      deleted,
    );
    expect(await database.client.physicalStock.count()).toBeGreaterThan(before);
  });

  it('has a snapshot of every sync, until it is too old', async () => {
    const snapshots = () =>
      database.client.stockSnapshot.groupBy({
        by: ['takenAt'],
        _sum: { quantity: true },
        orderBy: { takenAt: 'asc' },
      });
    const total = async () => {
      const { _sum: sum } = await database.client.physicalStock.aggregate({
        where: { deletedAt: null },
        _sum: { quantity: true },
      });
      return sum.quantity;
    };

    await sync('physicalStock');
    const first = { takenAt: sap.now, _sum: { quantity: await total() } };
    pass(DAY);
    await sync('physicalStock');
    const second = { takenAt: sap.now, _sum: { quantity: await total() } };
    expect(await snapshots()).toEqual([first, second]);

    pass(DAY + MINUTE);
    await sync('physicalStock');

    expect((await snapshots()).map(({ takenAt }) => takenAt)).toEqual([second.takenAt, sap.now]);
  });
});

it('brings back a record that SAP has again', async () => {
  await sync('storageTypes');
  await database.client.storageType.updateMany({ data: { deletedAt: START } });

  pass(MINUTE);
  await sync('storageTypes');

  await expectSameAsSap('storageTypes');
});

describe('a run that fails', () => {
  /** SAP rejects such requests. The adapter doesn't repeat those. */
  const reject = (pattern: RegExp) => {
    sap.intercept = ({ url = '' }, response) => {
      if (!pattern.test(url)) {
        return false;
      }
      response.writeHead(400, { 'content-type': 'application/json' }).end('{}');
      return true;
    };
  };

  it('says so and leaves the watermark, but keeps what it has read', async () => {
    await sync('warehouseTasks');
    const before = await watermarks();
    expect(before).toHaveLength(2);

    pass(2 * 60 * MINUTE);
    // What has changed is read before that.
    reject(/filter=[^&]*WhseTaskConfUTCDateTime/);
    await expect(sync('warehouseTasks')).rejects.toMatchObject({ name: 'IncompleteJobError' });

    expect(await watermarks()).toEqual(before);
    const runs = await database.client.syncRun.findMany({ where: { startedAt: sap.now } });
    expect(runs).toHaveLength(2);
    for (const run of runs) {
      expect(run).toMatchObject({ status: 'failed', mode: 'delta', deletedCount: 0 });
      expect(run.error).not.toBe('');
      expect(run.errorCode).toMatch(/^SAP_/);
    }
    expect(runs.some(({ storedCount }) => storedCount > 0)).toBe(true);

    sap.intercept = undefined;
    pass(MINUTE);
    await sync('warehouseTasks');
    await expectSameAsSap('warehouseTasks');
  });

  it('never takes for deleted what it did not get to see', async () => {
    await sync('storageBins');
    const before = await database.client.storageBin.count();

    pass(MINUTE);
    reject(/skiptoken/);
    await expect(sync('storageBins', 'full')).rejects.toThrow();

    expect(await database.client.storageBin.count({ where: { deletedAt: null } })).toBe(before);
  });

  it('keeps nothing of its last step when a part of that fails', async () => {
    await sync('physicalStock');
    await database.client.$executeRaw`ALTER TABLE stock_snapshots RENAME TO renamed`;
    try {
      pass(8 * 60 * MINUTE);
      await expect(sync('physicalStock')).rejects.toThrow();
    } finally {
      await database.client.$executeRaw`ALTER TABLE renamed RENAME TO stock_snapshots`;
    }

    expect(await database.client.physicalStock.count({ where: { deletedAt: sap.now } })).toBe(0);
    const [run] = await database.client.syncRun.findMany({ where: { startedAt: sap.now } });
    expect(run).toMatchObject({
      status: 'failed',
      error: 'Something went wrong on our side. The log says more.',
      errorCode: 'INTERNAL_ERROR',
    });
  });
});

it('closes a run that was interrupted when the next one of the entity begins', async () => {
  const run = { adapter: 'mock', mode: 'full', warehouseCode: null, startedAt: START } as const;
  await database.client.syncRun.createMany({
    data: [
      { ...run, entity: 'warehouses' },
      { ...run, entity: 'storageTypes' },
    ],
  });

  pass(MINUTE);
  await sync('warehouses');

  const runs = await database.client.syncRun.findMany({ orderBy: { id: 'asc' } });
  expect(runs.map(({ entity, status }) => [entity, status])).toEqual([
    ['warehouses', 'failed'],
    ['storageTypes', 'running'],
    ['warehouses', 'succeeded'],
  ]);
  expect(runs[0]).toMatchObject({ finishedAt: sap.now, errorCode: 'SYNC_INTERRUPTED' });
});
