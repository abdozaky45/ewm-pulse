import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { Clock } from '../../src/shared/clock/clock';
import { DatabaseContext } from '../../src/shared/database/database-context';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';
import { NOW, seedKpiDataset } from './support/kpi-dataset';

let app: NestFastifyApplication;

beforeAll(async () => {
  app = await startIntegrationApp({ TIME_ZONE: 'Europe/Berlin', KPI_CACHE_SECONDS: '0' });
  jest.spyOn(app.get(Clock), 'now').mockReturnValue(NOW);
  await emptyDatabase(app);
  await seedKpiDataset(app.get(DatabaseContext));
});

afterAll(() => app.close());

async function kpi(path: string): Promise<unknown> {
  const response = await app.inject({ method: 'GET', url: `/api/v1/kpis/${path}` });
  expect(response.statusCode).toBe(200);
  return response.json<{ data: unknown }>().data;
}

const byType = (counts: Record<string, number>) => ({
  putaway: 0,
  picking: 0,
  internalMovement: 0,
  physicalInventory: 0,
  postingChange: 0,
  unknown: 0,
  ...counts,
});

/** From midnight on Tuesday until now. */
const LAST_7_DAYS = {
  from: '2026-03-23T23:00:00.000Z',
  to: '2026-03-30T10:30:00.000Z',
  timeZone: 'Europe/Berlin',
};
/** When the days begin, and the end of the last one. The 29th has only 23 hours. */
const MIDNIGHTS = [
  '2026-03-23T23:00:00.000Z',
  '2026-03-24T23:00:00.000Z',
  '2026-03-25T23:00:00.000Z',
  '2026-03-26T23:00:00.000Z',
  '2026-03-27T23:00:00.000Z',
  '2026-03-28T23:00:00.000Z',
  '2026-03-29T22:00:00.000Z',
  '2026-03-30T10:30:00.000Z',
];
const day = (index: number) => ({ startsAt: MIDNIGHTS[index], endsAt: MIDNIGHTS[index + 1] });

describe('overview', () => {
  it('sums up all warehouses', async () => {
    expect(await kpi('overview')).toEqual({
      asOf: '2026-03-30T10:00:00.000Z',
      stale: true,
      timeZone: 'Europe/Berlin',
      range: LAST_7_DAYS,
      openTasks: { total: 7, byType: byType({ picking: 4, putaway: 2, internalMovement: 1 }) },
      tasksConfirmedToday: 4,
      throughput: { last24Hours: 6, previous24Hours: 4, changePercent: 50 },
      openWarehouseOrders: { total: 5, open: 2, inProcess: 2, unknown: 1 },
      binUtilization: { occupiedBins: 4, totalBins: 9, percent: 44.4 },
      openDeliveries: { inbound: { open: 6, overdue: 3 }, outbound: { open: 3, overdue: 1 } },
      canceledTasks: { canceled: 2, confirmed: 12, percent: 14.3 },
    });
  });

  it('has no percentage where there is nothing to compare with', async () => {
    expect(await kpi('overview?warehouseCode=WH02')).toMatchObject({
      openTasks: { total: 1 },
      throughput: { last24Hours: 1, previous24Hours: 0, changePercent: null },
      openWarehouseOrders: { total: 1, open: 0, inProcess: 1 },
      binUtilization: { occupiedBins: 1, totalBins: 2, percent: 50 },
      canceledTasks: { canceled: 0, confirmed: 1, percent: 0 },
    });
    expect(await kpi('overview?from=2026-03-01T00:00:00Z&to=2026-03-02T00:00:00Z')).toMatchObject({
      canceledTasks: { canceled: 0, confirmed: 0, percent: null },
    });
  });

  it('begins today where the user is', async () => {
    // Midnight in New York was at 4:00 in UTC.
    expect(await kpi('overview?timeZone=America/New_York')).toMatchObject({
      tasksConfirmedToday: 3,
    });
  });
});

describe('throughput', () => {
  it('counts per day, also the days without work', async () => {
    const none = { total: 0, byType: byType({}) };

    expect(await kpi('throughput')).toEqual({
      asOf: '2026-03-30T10:28:00.000Z',
      stale: false,
      timeZone: 'Europe/Berlin',
      range: LAST_7_DAYS,
      bucket: 'day',
      total: 12,
      byType: byType({ picking: 7, putaway: 4, postingChange: 1 }),
      buckets: [
        { ...day(0), isFinal: true, total: 1, byType: byType({ putaway: 1 }) },
        { ...day(1), isFinal: true, ...none },
        { ...day(2), isFinal: true, ...none },
        { ...day(3), isFinal: true, ...none },
        { ...day(4), isFinal: true, total: 3, byType: byType({ picking: 1, putaway: 2 }) },
        { ...day(5), isFinal: true, total: 4, byType: byType({ picking: 3, postingChange: 1 }) },
        { ...day(6), isFinal: false, total: 4, byType: byType({ picking: 3, putaway: 1 }) },
      ],
    });
  });

  it('takes whole days, which begin where the warehouses are', async () => {
    const days = await kpi('throughput?from=2026-03-28&to=2026-03-30');
    const moments = 'from=2026-03-27T23:00:00Z&to=2026-03-29T22:00:00Z';

    expect(days).toMatchObject({ total: 7, range: { from: MIDNIGHTS[4], to: MIDNIGHTS[6] } });
    expect(days).toEqual(await kpi(`throughput?${moments}`));
  });

  it('counts per hour, of which one is missing when the clocks go forward', async () => {
    // From midnight until four o’clock on Sunday. All of it is over.
    const answer = await kpi(
      'throughput?bucket=hour&from=2026-03-29T00:00:00%2B01:00&to=2026-03-29T04:00:00%2B02:00',
    );

    expect(answer).toMatchObject({
      bucket: 'hour',
      total: 1,
      buckets: [
        {
          startsAt: '2026-03-28T23:00:00.000Z',
          endsAt: '2026-03-29T00:00:00.000Z',
          total: 1,
          isFinal: true,
        },
        {
          startsAt: '2026-03-29T00:00:00.000Z',
          endsAt: '2026-03-29T01:00:00.000Z',
          total: 0,
          isFinal: true,
        },
        {
          startsAt: '2026-03-29T01:00:00.000Z',
          endsAt: '2026-03-29T02:00:00.000Z',
          total: 0,
          isFinal: true,
        },
      ],
    });
  });

  it('is about one warehouse when asked for it', async () => {
    expect(await kpi('throughput?warehouseCode=WH02')).toMatchObject({ total: 1 });
  });
});

describe('task aging', () => {
  it('puts every open task into the group of its age', async () => {
    expect(await kpi('task-aging')).toEqual({
      asOf: '2026-03-30T10:28:00.000Z',
      stale: false,
      timeZone: 'Europe/Berlin',
      total: 7,
      byType: byType({ picking: 4, putaway: 2, internalMovement: 1 }),
      oldestCreatedAt: '2026-03-27T10:30:00.000Z',
      groups: [
        { fromHours: 0, toHours: 1, total: 2, byType: byType({ picking: 2 }) },
        { fromHours: 1, toHours: 4, total: 1, byType: byType({ picking: 1 }) },
        { fromHours: 4, toHours: 24, total: 2, byType: byType({ picking: 1, putaway: 1 }) },
        {
          fromHours: 24,
          toHours: null,
          total: 2,
          byType: byType({ putaway: 1, internalMovement: 1 }),
        },
      ],
    });
  });

  it('is about now, whatever the range', async () => {
    expect(await kpi('task-aging?preset=today')).toEqual(await kpi('task-aging'));
  });
});

describe('cycle time', () => {
  const of = (type: string, count: number, medianSeconds: number, p90Seconds: number) => ({
    type,
    count,
    medianSeconds,
    p90Seconds,
  });

  it('has the median and the 90th percentile, for the range and for each day', async () => {
    expect(await kpi('cycle-time')).toEqual({
      asOf: '2026-03-30T10:28:00.000Z',
      stale: false,
      timeZone: 'Europe/Berlin',
      range: LAST_7_DAYS,
      byType: [
        // 100, 200, 300, 400
        of('putaway', 4, 250, 370),
        // 10, 20, 30, 40, 50, 60, 1000
        of('picking', 7, 40, 436),
        of('postingChange', 1, 0, 0),
      ],
      days: [
        { ...day(0), byType: [of('putaway', 1, 400, 400)] },
        { ...day(1), byType: [] },
        { ...day(2), byType: [] },
        { ...day(3), byType: [] },
        { ...day(4), byType: [of('putaway', 2, 250, 290), of('picking', 1, 60, 60)] },
        { ...day(5), byType: [of('picking', 3, 40, 48), of('postingChange', 1, 0, 0)] },
        { ...day(6), byType: [of('putaway', 1, 100, 100), of('picking', 3, 20, 804)] },
      ],
    });
  });

  it('interpolates between the two values in the middle', async () => {
    // 10, 20, 30, 40, 50, 60
    expect(await kpi('cycle-time?warehouseCode=WH01')).toMatchObject({
      byType: [{}, of('picking', 6, 35, 55), {}],
    });
  });
});

describe('bin utilization', () => {
  it('counts the bins with stock in them, overall and per storage type', async () => {
    const type = (
      warehouseCode: string,
      storageTypeCode: string,
      occupiedBins: number,
      totalBins: number,
      percent: number,
    ) => ({ warehouseCode, storageTypeCode, occupiedBins, totalBins, percent });

    expect(await kpi('bin-utilization')).toEqual({
      asOf: '2026-03-30T10:00:00.000Z',
      stale: false,
      timeZone: 'Europe/Berlin',
      occupiedBins: 4,
      totalBins: 9,
      percent: 44.4,
      byStorageType: [
        type('WH01', '0010', 2, 4, 50),
        type('WH01', '0020', 1, 3, 33.3),
        type('WH02', '0010', 1, 2, 50),
      ],
    });
  });
});

describe('stock', () => {
  const point = (date: number, quantity: number | null, isFinal = true) => ({
    date: `2026-03-${String(date)}`,
    quantity,
    isFinal,
  });

  it('keeps units apart, and leaves a gap in the trend where a warehouse is missing', async () => {
    expect(await kpi('stock?preset=last7Days&top=2')).toEqual({
      asOf: '2026-03-30T10:00:00.000Z',
      stale: false,
      timeZone: 'Europe/Berlin',
      range: LAST_7_DAYS,
      units: [
        {
          unit: 'PC',
          quantity: 202.5,
          topProducts: [
            { productCode: 'P1', quantity: 145.5, binCount: 3 },
            { productCode: 'P2', quantity: 50, binCount: 1 },
          ],
          byStorageType: [
            { warehouseCode: 'WH01', storageTypeCode: '0010', quantity: 187, binCount: 3 },
            { warehouseCode: 'WH01', storageTypeCode: null, quantity: 5.5, binCount: 0 },
            { warehouseCode: 'WH02', storageTypeCode: '0010', quantity: 10, binCount: 1 },
          ],
          trend: [
            point(24, null),
            point(25, 120),
            point(26, 135),
            point(27, 146),
            point(28, null),
            point(29, 158),
            point(30, 202.5, false),
          ],
        },
        {
          unit: 'KG',
          quantity: 0.3,
          topProducts: [{ productCode: 'P3', quantity: 0.3, binCount: 2 }],
          byStorageType: [
            { warehouseCode: 'WH01', storageTypeCode: '0020', quantity: 0.1, binCount: 1 },
            { warehouseCode: 'WH02', storageTypeCode: '0010', quantity: 0.2, binCount: 1 },
          ],
          trend: [
            point(24, null),
            point(25, 0),
            point(26, 1),
            point(27, 0),
            point(28, null),
            point(29, 0),
            point(30, 0.3, false),
          ],
        },
      ],
    });
  });

  it('shows the last 30 days by default', async () => {
    const { units } = (await kpi('stock?warehouseCode=WH02')) as {
      units: { unit: string; trend: unknown[] }[];
    };
    const trend = units.find(({ unit }) => unit === 'PC')?.trend;

    expect(trend).toHaveLength(30);
    expect(trend?.slice(-4)).toEqual([
      point(27, 6),
      point(28, 7),
      point(29, 8),
      point(30, 10, false),
    ]);
  });

  it('has a past without a present for a range that is over', async () => {
    const answer = await kpi(
      'stock?warehouseCode=WH01&from=2026-03-26T00:00:00%2B01:00&to=2026-03-28T00:00:00%2B01:00',
    );

    expect(answer).toMatchObject({
      units: [{ unit: 'PC', trend: [point(26, 130), point(27, 140)] }, { unit: 'KG' }],
    });
  });
});

describe('deliveries', () => {
  const overdue = (...counts: number[]) =>
    [
      { fromDays: 0, toDays: 1 },
      { fromDays: 1, toDays: 3 },
      { fromDays: 3, toDays: 7 },
      { fromDays: 7, toDays: null },
    ].map((group, index) => ({ ...group, count: counts[index] }));

  it('counts what is open, and how much of it is late', async () => {
    expect(await kpi('deliveries')).toEqual({
      asOf: '2026-03-30T10:19:00.000Z',
      // They are synced every five minutes, and the last time was eleven minutes ago.
      stale: true,
      timeZone: 'Europe/Berlin',
      inbound: {
        open: 6,
        byStatus: { notStarted: 4, partial: 1, unknown: 1 },
        withoutDate: 1,
        notDue: 2,
        overdue: 3,
        overdueByDays: overdue(1, 1, 0, 1),
      },
      outbound: {
        open: 3,
        byStatus: { notStarted: 2, partial: 1, unknown: 0 },
        withoutDate: 1,
        notDue: 1,
        overdue: 1,
        overdueByDays: overdue(0, 0, 1, 0),
      },
    });
  });
});

describe('a warehouse', () => {
  it.each(['WH03', 'WH99'])('that SAP does not have is not found: %s', async (warehouseCode) => {
    const url = `/api/v1/kpis/stock?warehouseCode=${warehouseCode}`;
    const response = await app.inject({ method: 'GET', url });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ error: { code: 'WAREHOUSE_NOT_FOUND' } });
  });
});

it('answers with zeros before the first sync, and says that it knows nothing yet', async () => {
  await emptyDatabase(app);
  const unknown = { asOf: null, stale: true };

  expect(await kpi('overview')).toMatchObject({
    ...unknown,
    openTasks: { total: 0 },
    binUtilization: { occupiedBins: 0, totalBins: 0, percent: null },
  });
  expect(await kpi('throughput')).toMatchObject({ ...unknown, total: 0 });
  expect(await kpi('task-aging')).toMatchObject({ ...unknown, total: 0, oldestCreatedAt: null });
  expect(await kpi('cycle-time')).toMatchObject({ ...unknown, byType: [] });
  expect(await kpi('bin-utilization')).toMatchObject({ ...unknown, byStorageType: [] });
  expect(await kpi('stock')).toMatchObject({ ...unknown, units: [] });
  expect(await kpi('deliveries')).toMatchObject({ ...unknown, inbound: { open: 0 } });
});
