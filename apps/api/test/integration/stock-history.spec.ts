import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { Clock } from '../../src/shared/clock/clock';
import { DatabaseContext } from '../../src/shared/database/database-context';
import { SyncEntityUseCase } from '../../src/sync';
import { startSapMock, type TestSapMock } from '../support/sap-mock';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

/** Midnight in Cairo is 22:00 in UTC in winter, and 21:00 from 24 April 2026 on. */
const TIME_ZONE = 'Africa/Cairo';

let sap: TestSapMock;
let app: NestFastifyApplication;
let database: DatabaseContext;

beforeAll(async () => {
  sap = await startSapMock(new Date());
  app = await startIntegrationApp({
    SAP_BASE_URL: sap.baseUrl,
    TIME_ZONE,
    SYNC_STOCK_RETENTION_DAYS: '3',
    SYNC_STOCK_DAILY_RETENTION_DAYS: '10',
  });
  database = app.get(DatabaseContext);
  jest.spyOn(app.get(Clock), 'now').mockImplementation(() => sap.now);
});

beforeEach(() => emptyDatabase(app));

afterAll(async () => {
  await app.close();
  await sap.close();
});

async function syncStockAt(time: string): Promise<void> {
  sap.now = new Date(time);
  await app.get(SyncEntityUseCase).execute({ entity: 'physicalStock', mode: 'delta' });
}

/** One line of a snapshot. Its other values don't matter here. */
const snapshot = (
  takenAt: string,
  productCode: string,
  quantity: number,
  place: { bin?: string | null; type?: string | null; unit?: string } = {},
) => ({
  warehouseCode: 'WH01',
  takenAt: new Date(takenAt),
  productCode,
  quantity,
  stockTypeCode: 'F',
  unit: place.unit ?? 'PC',
  storageTypeCode: place.type === undefined ? '0010' : place.type,
  binCode: place.bin === undefined ? 'A' : place.bin,
});

const totalsOf = async (warehouseCode: string, days?: readonly string[]) => {
  const rows = await database.client.stockDailyTotal.findMany({
    where: { warehouseCode, ...(days && { day: { in: days.map((day) => new Date(day)) } }) },
    orderBy: [{ day: 'asc' }, { storageTypeCode: 'asc' }, { productCode: 'asc' }, { unit: 'asc' }],
  });
  return rows.map(({ day, storageTypeCode, productCode, quantity, unit, binCount }) =>
    [
      day.toISOString().slice(0, 10),
      storageTypeCode || '-',
      productCode,
      `${quantity.toString()} ${unit}`,
      `${String(binCount)} bins`,
    ].join(' '),
  );
};
const daysOf = async (warehouseCode: string) => {
  const rows = await database.client.stockDailyTotal.findMany({
    where: { warehouseCode },
    distinct: ['day'],
    orderBy: { day: 'asc' },
  });
  return rows.map(({ day }) => day.toISOString().slice(0, 10));
};

it('adds up the last snapshot of each finished day, also of days before it was there', async () => {
  await database.client.stockSnapshot.createMany({
    data: [
      // 18 March, two snapshots. Only the last one counts.
      snapshot('2026-03-18T08:00:00Z', 'P1', 100),
      snapshot('2026-03-18T21:59:59Z', 'P1', 10),
      snapshot('2026-03-18T21:59:59Z', 'P1', 5, { bin: 'B' }),
      snapshot('2026-03-18T21:59:59Z', 'P2', 3),
      snapshot('2026-03-18T21:59:59Z', 'P2', 4, { unit: 'EA' }),
      snapshot('2026-03-18T21:59:59Z', 'P1', 7, { type: '0020', bin: 'C' }),
      snapshot('2026-03-18T21:59:59Z', 'P1', 1, { type: null, bin: null }),
      // Midnight in Cairo, so this is 19 March. There is nothing about 20 March.
      snapshot('2026-03-18T22:00:00Z', 'P1', 20),
    ],
  });

  await syncStockAt('2026-03-21T10:00:00Z');

  expect(await totalsOf('WH01')).toEqual([
    '2026-03-18 - P1 1 PC 0 bins',
    '2026-03-18 0010 P1 15 PC 2 bins',
    '2026-03-18 0010 P2 4 EA 1 bins',
    '2026-03-18 0010 P2 3 PC 1 bins',
    '2026-03-18 0020 P1 7 PC 1 bins',
    '2026-03-19 0010 P1 20 PC 1 bins',
  ]);
});

it('does each day once, after it has ended, and doesn’t touch it again', async () => {
  await syncStockAt('2026-03-18T10:00:00Z');
  await syncStockAt('2026-03-18T21:30:00Z');
  expect(await daysOf('WH01')).toEqual([]);

  await syncStockAt('2026-03-18T22:05:00Z');
  expect(await daysOf('WH01')).toEqual(['2026-03-18']);
  expect(await daysOf('WH02')).toEqual(['2026-03-18']);

  const built = await totalsOf('WH01');
  const { _sum: snapshotSum } = await database.client.stockSnapshot.aggregate({
    where: { warehouseCode: 'WH01', takenAt: new Date('2026-03-18T21:30:00Z') },
    _sum: { quantity: true },
  });
  const { _sum: dailySum } = await database.client.stockDailyTotal.aggregate({
    where: { warehouseCode: 'WH01' },
    _sum: { quantity: true },
  });
  expect(dailySum.quantity).toEqual(snapshotSum.quantity);

  await database.client.stockSnapshot.updateMany({ data: { quantity: 1 } });
  await syncStockAt('2026-03-18T23:00:00Z');
  expect(await totalsOf('WH01')).toEqual(built);
});

it('keeps the totals longer than the snapshots, and makes them before the snapshots go', async () => {
  await database.client.stockSnapshot.createMany({
    data: [snapshot('2026-03-10T10:00:00Z', 'P1', 1), snapshot('2026-03-11T10:00:00Z', 'P1', 2)],
  });

  // Both snapshots are older than three days, and 10 March is the tenth day before this one.
  await syncStockAt('2026-03-20T10:00:00Z');
  expect(await daysOf('WH01')).toEqual(['2026-03-10', '2026-03-11']);
  expect(await database.client.stockSnapshot.count({ where: { productCode: 'P1' } })).toBe(0);

  await syncStockAt('2026-03-20T22:00:00Z');
  expect(await daysOf('WH01')).toEqual(['2026-03-11', '2026-03-20']);
});
