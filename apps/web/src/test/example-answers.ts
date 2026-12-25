import type { Schemas } from '@ewm-pulse/contracts';

import { jsonResponse, paginatedResponse, successResponse } from './api-responses';
import { FRESH } from './queries';

const range = {
  from: '2026-03-16T23:00:00.000Z',
  to: '2026-03-18T12:00:00.000Z',
  timeZone: FRESH.timeZone,
};
const YESTERDAY = { startsAt: range.from, endsAt: '2026-03-17T23:00:00.000Z' };
const TODAY = { startsAt: YESTERDAY.endsAt, endsAt: range.to };

const byType: Schemas['TasksByTypeDto'] = {
  putaway: 12,
  picking: 340,
  internalMovement: 5,
  physicalInventory: 3,
  postingChange: 2,
  unknown: 1,
};
const total = 363;
const cycleTimes: Schemas['CycleTimeDto']['byType'] = [
  { type: 'putaway', count: 12, medianSeconds: 7_039, p90Seconds: 90_000 },
  { type: 'unknown', count: 1, medianSeconds: 45, p90Seconds: 45 },
];

const overview: Schemas['OverviewDto'] = {
  ...FRESH,
  range,
  openTasks: { total, byType },
  tasksConfirmedToday: 9,
  throughput: { last24Hours: 302, previous24Hours: 291, changePercent: 3.8 },
  canceledTasks: { canceled: 83, confirmed: 1_466, percent: 5.4 },
  openWarehouseOrders: { total: 8, open: 5, inProcess: 1, unknown: 2 },
  binUtilization: { totalBins: 2_868, occupiedBins: 1_710, percent: 59.6 },
  openDeliveries: { inbound: { open: 28, overdue: 3 }, outbound: { open: 60, overdue: 0 } },
};
const throughput: Schemas['ThroughputDto'] = {
  ...FRESH,
  range,
  bucket: 'day',
  total: 2 * total,
  byType,
  buckets: [
    { ...YESTERDAY, total, byType, isFinal: true },
    { ...TODAY, total, byType, isFinal: false },
  ],
};
const taskAging: Schemas['TaskAgingDto'] = {
  ...FRESH,
  total,
  byType,
  oldestCreatedAt: '2026-03-16T23:30:00.000Z',
  groups: [
    { fromHours: 0, toHours: 1, total, byType },
    { fromHours: 1, toHours: 4, total, byType },
    { fromHours: 24, toHours: null, total, byType },
  ],
};
const cycleTime: Schemas['CycleTimeDto'] = {
  ...FRESH,
  range,
  byType: cycleTimes,
  days: [
    { ...YESTERDAY, byType: cycleTimes },
    { ...TODAY, byType: [] },
  ],
};
const binUtilization: Schemas['BinUtilizationDto'] = {
  ...FRESH,
  totalBins: 810,
  occupiedBins: 210,
  percent: 25.9,
  byStorageType: [
    {
      warehouseCode: 'WH01',
      storageTypeCode: '0050',
      totalBins: 800,
      occupiedBins: 200,
      percent: 25,
    },
    {
      warehouseCode: 'WH01',
      storageTypeCode: '9010',
      totalBins: 10,
      occupiedBins: 10,
      percent: 100,
    },
  ],
};
const stock: Schemas['StockDto'] = {
  ...FRESH,
  range,
  units: ['PC', 'KG'].map((unit) => ({
    unit,
    quantity: 159_878,
    topProducts: [{ productCode: 'PROD-1001', quantity: 4_370, binCount: 26 }],
    byStorageType: [],
    trend: [
      { date: '2026-03-17', quantity: 150_000, isFinal: true },
      { date: '2026-03-18', quantity: 159_878, isFinal: false },
    ],
  })),
};
const openDeliveries: Schemas['OpenDeliveriesDto'] = {
  open: 60,
  byStatus: { notStarted: 40, partial: 15, unknown: 5 },
  overdue: 7,
  notDue: 50,
  withoutDate: 3,
  overdueByDays: [
    { fromDays: 0, toDays: 1, count: 4 },
    { fromDays: 1, toDays: 3, count: 2 },
    { fromDays: 7, toDays: null, count: 1 },
  ],
};
const deliveries: Schemas['DeliveriesDto'] = {
  ...FRESH,
  inbound: openDeliveries,
  outbound: openDeliveries,
};

const entity = (
  name: Schemas['SyncEntity'],
  health: Schemas['SyncHealth'],
): Schemas['EntitySyncStatusDto'] => ({
  entity: name,
  health,
  isRunning: health === 'late',
  lastSuccessAt: health === 'neverSynced' ? null : '2026-03-18T11:57:00.000Z',
  lastAttemptAt: health === 'neverSynced' ? null : '2026-03-18T11:57:00.000Z',
  lagSeconds: health === 'neverSynced' ? null : 180,
  intervalSeconds: 120,
  recordCount: 12_940,
  failures:
    health === 'failed'
      ? [{ warehouseCode: 'WH02', error: 'Only in English.', errorCode: 'SAP_UNREACHABLE' }]
      : [],
});
const syncStatus: Schemas['SyncStatusDto'] = {
  isEnabled: true,
  isManualTriggerEnabled: true,
  timeZone: FRESH.timeZone,
  entities: [
    entity('warehouses', 'upToDate'),
    entity('storageTypes', 'late'),
    entity('storageBins', 'failed'),
    entity('warehouseOrders', 'neverSynced'),
    entity('warehouseTasks', 'upToDate'),
    entity('physicalStock', 'upToDate'),
    entity('deliveryOrders', 'upToDate'),
  ],
};
const run: Schemas['SyncRunDto'] = {
  id: '019b0000-0000-7000-8000-000000000001',
  adapter: 'mock',
  entity: 'warehouseTasks',
  mode: 'delta',
  warehouseCode: 'WH01',
  status: 'succeeded',
  startedAt: '2026-03-18T12:00:00.000Z',
  finishedAt: '2026-03-18T12:00:01.240Z',
  durationMs: 1_240,
  error: null,
  errorCode: null,
  counts: { fetched: 1_290, stored: 17, skipped: 1_273, deleted: 0 },
};
const syncRuns: Schemas['SyncRunDto'][] = [
  { ...run, id: '1', status: 'running', finishedAt: null, durationMs: null },
  { ...run, id: '2', mode: 'full', warehouseCode: null },
  { ...run, id: '3', status: 'failed', error: 'Only in English.', errorCode: 'SYNC_INTERRUPTED' },
];
const sapStatus: Schemas['SapStatusDto'] = {
  adapter: 'mock',
  host: 'localhost:3110',
  reachable: false,
  latencyMs: null,
  problem: 'Only in English.',
  problemCode: 'SAP_TIMEOUT',
  checkedAt: '2026-03-18T12:00:00.000Z',
};
const warehouses: Schemas['WarehouseDto'][] = [
  { warehouseCode: 'WH01' },
  { warehouseCode: 'WH02' },
];

const ANSWERS: Readonly<Record<string, () => Response>> = {
  '/api/v1/warehouses': () => successResponse(warehouses),
  '/api/v1/kpis/overview': () => successResponse(overview),
  '/api/v1/kpis/throughput': () => successResponse(throughput),
  '/api/v1/kpis/task-aging': () => successResponse(taskAging),
  '/api/v1/kpis/cycle-time': () => successResponse(cycleTime),
  '/api/v1/kpis/bin-utilization': () => successResponse(binUtilization),
  '/api/v1/kpis/stock': () => successResponse(stock),
  '/api/v1/kpis/deliveries': () => successResponse(deliveries),
  '/api/v1/sync/status': () => successResponse(syncStatus),
  '/api/v1/sync/runs': () =>
    paginatedResponse(syncRuns, { page: 2, pageSize: 3, totalItems: 9, totalPages: 3 }),
  '/api/v1/sap/status': () => successResponse(sapStatus),
  '/health/ready': () => successResponse({ database: 'up', redis: 'up' }),
};

/** Answers every request of every page, with one example of each thing that can be in it. Takes the place of `fetch`. */
export function answerWithExamples(input: RequestInfo | URL): Promise<Response> {
  const path = String(input instanceof Request ? input.url : input).split('?')[0] ?? '';
  const answer = ANSWERS[path];
  return Promise.resolve(answer ? answer() : jsonResponse(404, { error: `No example of ${path}` }));
}
