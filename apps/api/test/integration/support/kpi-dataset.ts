import type { DatabaseContext } from '../../../src/shared/database/database-context';
import type { Prisma } from '../../../src/shared/database/generated/client';

/**
 * A small warehouse whose KPIs can be calculated by hand. It is Monday, half past twelve in Berlin, and on Sunday the
 * clocks went forward. WH99 is gone, so nothing of it may ever count.
 */
export const NOW = new Date('2026-03-30T10:30:00Z');

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const at = (time: string) => new Date(time);
const ago = (ms: number) => new Date(NOW.getTime() - ms);

let lastNumber = 0;
const nextNumber = () => String((lastNumber += 1));

const ours = (isDeleted = false) => ({
  contentHash: '-',
  firstSeenAt: NOW,
  lastSeenAt: NOW,
  deletedAt: isDeleted ? NOW : null,
});

type TaskType = Prisma.WarehouseTaskCreateManyInput['type'];
interface Extras {
  readonly in?: string;
  readonly isDeleted?: boolean;
}

function task(
  type: TaskType,
  rest: Partial<Prisma.WarehouseTaskCreateManyInput>,
  { in: warehouseCode = 'WH01', isDeleted }: Extras = {},
): Prisma.WarehouseTaskCreateManyInput {
  return {
    warehouseCode,
    taskNumber: nextNumber(),
    type,
    status: 'open',
    plannedQuantity: 1,
    actualQuantity: 0,
    differenceQuantity: 0,
    createdAt: NOW,
    changedAt: NOW,
    ...rest,
    ...ours(isDeleted),
  };
}

const open = (type: TaskType, age: number, extras?: Extras) =>
  task(type, { createdAt: ago(age) }, extras);

const confirmed = (type: TaskType, time: string, seconds: number, extras?: Extras) =>
  task(
    type,
    {
      status: 'confirmed',
      confirmedAt: at(time),
      createdAt: new Date(at(time).getTime() - seconds * 1000),
    },
    extras,
  );

const canceled = (type: TaskType, time: string, extras?: Extras) =>
  task(type, { status: 'canceled', canceledAt: at(time), createdAt: at(time) }, extras);

const TASKS = [
  open('picking', HOUR - 1000),
  open('picking', HOUR),
  task('putaway', { status: 'waiting', createdAt: ago(4 * HOUR) }),
  open('picking', 23 * HOUR),
  open('putaway', 24 * HOUR),
  task('internalMovement', { status: 'unknown', createdAt: ago(3 * DAY) }),
  open('picking', 2 * HOUR, { isDeleted: true }),
  open('picking', 30 * MINUTE, { in: 'WH02' }),
  open('picking', 10 * MINUTE, { in: 'WH99' }),

  // Monday, which began at 22:00 in UTC.
  confirmed('picking', '2026-03-30T10:00:00Z', 10),
  confirmed('picking', '2026-03-29T22:00:00Z', 20),
  confirmed('putaway', '2026-03-30T09:00:00Z', 100, { isDeleted: true }),
  confirmed('picking', '2026-03-30T08:00:00Z', 1000, { in: 'WH02' }),
  confirmed('picking', '2026-03-30T08:00:00Z', 1, { in: 'WH99' }),
  // This very moment is not part of any range that ends now.
  confirmed('picking', '2026-03-30T10:30:00Z', 1),
  // Sunday. The second one is exactly 24 hours ago, and the last one is midnight.
  confirmed('picking', '2026-03-29T21:59:59.999Z', 30),
  confirmed('picking', '2026-03-29T10:30:00Z', 40),
  confirmed('picking', '2026-03-29T10:29:59Z', 50),
  confirmed('postingChange', '2026-03-28T23:00:00Z', 0),
  // Saturday. The second one is exactly 48 hours ago.
  confirmed('picking', '2026-03-28T22:59:59Z', 60),
  confirmed('putaway', '2026-03-28T10:30:00Z', 200),
  confirmed('putaway', '2026-03-28T10:29:59Z', 300),
  // Midnight on Tuesday, when the last seven days begin, and just before that.
  confirmed('putaway', '2026-03-23T23:00:00Z', 400),
  confirmed('putaway', '2026-03-23T22:59:59Z', 500),

  canceled('picking', '2026-03-30T09:00:00Z'),
  canceled('putaway', '2026-03-29T12:00:00Z', { isDeleted: true }),
  canceled('picking', '2026-03-20T12:00:00Z'),
];

const order = (
  status: Prisma.WarehouseOrderCreateManyInput['status'],
  { in: warehouseCode = 'WH01', isDeleted }: Extras = {},
) => ({
  warehouseCode,
  orderNumber: nextNumber(),
  status,
  createdAt: NOW,
  changedAt: NOW,
  ...ours(isDeleted),
});

const ORDERS = [
  order('open'),
  order('open'),
  order('inProcess'),
  order('unknown'),
  order('confirmed'),
  order('canceled'),
  order('open', { isDeleted: true }),
  order('inProcess', { in: 'WH02' }),
  order('open', { in: 'WH99' }),
];

const bin = (binCode: string, storageTypeCode: string, extras: Extras = {}) => ({
  warehouseCode: extras.in ?? 'WH01',
  binCode,
  storageTypeCode,
  // Wrong on purpose. SAP doesn't say when it changes, so nobody may use it.
  isEmpty: true,
  isFull: false,
  isBlockedForPutaway: false,
  isBlockedForRemoval: false,
  isBlockedForInventory: false,
  usedWeight: 0,
  ...ours(extras.isDeleted),
});

const BINS = [
  ...['A1', 'A2', 'A3', 'A4'].map((code) => bin(code, '0010')),
  ...['B1', 'B2', 'B3'].map((code) => bin(code, '0020')),
  bin('A9', '0010', { isDeleted: true }),
  bin('A1', '0010', { in: 'WH02' }),
  bin('A2', '0010', { in: 'WH02' }),
  bin('X1', '0010', { in: 'WH99' }),
];

const stock = (
  productCode: string,
  amount: string,
  place: readonly [storageTypeCode: string, binCode: string] | undefined,
  { in: warehouseCode = 'WH01', isDeleted }: Extras = {},
) => {
  const [quantity = '', unit = ''] = amount.split(' ');
  return {
    warehouseCode,
    stockKey: nextNumber(),
    productCode,
    stockTypeCode: 'F',
    quantity,
    unit,
    storageTypeCode: place?.[0] ?? null,
    binCode: place?.[1] ?? null,
    isBlockedForInventory: false,
    ...ours(isDeleted),
  };
};

const STOCK = [
  // Two products in one bin.
  stock('P1', '100 PC', ['0010', 'A1']),
  stock('P2', '50 PC', ['0010', 'A1']),
  stock('P1', '30 PC', ['0010', 'A2']),
  stock('P2', '0 PC', ['0010', 'A3']),
  stock('P1', '1000 PC', ['0010', 'A4'], { isDeleted: true }),
  // In a bin that SAP has no more, and on a forklift.
  stock('P4', '7 PC', ['0010', 'A9']),
  stock('P1', '5.5 PC', undefined),
  stock('P3', '0.1 KG', ['0020', 'B1']),
  stock('P1', '10 PC', ['0010', 'A1'], { in: 'WH02' }),
  stock('P3', '0.2 KG', ['0010', 'A1'], { in: 'WH02' }),
  stock('P1', '9999 PC', ['0010', 'X1'], { in: 'WH99' }),
];

const total = (warehouseCode: string, day: number, amount: string, storageTypeCode = '0010') => {
  const [quantity = '', unit = ''] = amount.split(' ');
  return {
    warehouseCode,
    day: at(`2026-03-${String(day)}`),
    storageTypeCode,
    productCode: 'P1',
    unit,
    quantity,
    binCount: 1,
  };
};

/** WH01 has nothing about the 28th, and WH02 begins a day later. */
const DAILY_TOTALS = [
  total('WH01', 25, '100 PC'),
  total('WH01', 25, '20 PC', '0020'),
  total('WH01', 26, '130 PC'),
  total('WH01', 26, '1 KG'),
  total('WH01', 27, '140 PC'),
  total('WH01', 29, '150 PC'),
  total('WH02', 26, '5 PC'),
  total('WH02', 27, '6 PC'),
  total('WH02', 28, '7 PC'),
  total('WH02', 29, '8 PC'),
  total('WH99', 29, '999 PC'),
];

const delivery = (
  direction: 'inbound' | 'outbound',
  completionStatus: Prisma.DeliveryOrderCreateManyInput['completionStatus'],
  plannedAt: Date | null,
  { in: warehouseCode = 'WH01', isDeleted }: Extras = {},
) => ({
  warehouseCode,
  direction,
  deliveryNumber: nextNumber(),
  documentTypeCode: 'INB',
  plannedAt,
  completionStatus,
  changedAt: NOW,
  ...ours(isDeleted),
});

/** It is late when it should have left. When the customer expects it makes no difference. */
const outbound = (
  completionStatus: Prisma.DeliveryOrderCreateManyInput['completionStatus'],
  plan: { readonly leaves: Date | null; readonly arrives: Date },
  extras?: Extras,
) => ({
  ...delivery('outbound', completionStatus, plan.arrives, extras),
  plannedGoodsIssueAt: plan.leaves,
});

const DELIVERIES = [
  delivery('inbound', 'notStarted', ago(MINUTE)),
  delivery('inbound', 'partial', ago(DAY)),
  delivery('inbound', 'notStarted', ago(10 * DAY)),
  delivery('inbound', 'notStarted', NOW),
  delivery('inbound', 'notStarted', ago(-DAY)),
  delivery('inbound', 'unknown', null),
  delivery('inbound', 'completed', ago(5 * DAY)),
  delivery('inbound', 'notRelevant', ago(5 * DAY)),
  delivery('inbound', 'notStarted', ago(5 * DAY), { isDeleted: true }),
  outbound('notStarted', { leaves: ago(3 * DAY), arrives: ago(-DAY) }, { in: 'WH02' }),
  outbound('notStarted', { leaves: ago(-MINUTE), arrives: ago(5 * DAY) }),
  outbound('partial', { leaves: null, arrives: ago(5 * DAY) }),
  outbound('completed', { leaves: ago(5 * DAY), arrives: ago(4 * DAY) }),
  delivery('inbound', 'notStarted', ago(5 * DAY), { in: 'WH99' }),
];

/** The deliveries are late by a minute, because they are synced every five. */
const LAST_SYNCS = {
  storageBins: '10:25',
  warehouseOrders: '10:29',
  warehouseTasks: '10:28',
  physicalStock: '10:00',
  deliveryOrders: '10:19',
} as const;

const RUNS = Object.entries(LAST_SYNCS).flatMap(([entity, time]) =>
  ['WH01', 'WH02'].map((warehouseCode) => ({
    adapter: 'mock',
    entity: entity as keyof typeof LAST_SYNCS,
    mode: 'delta' as const,
    warehouseCode,
    status: 'succeeded' as const,
    startedAt: at(`2026-03-30T${time}:00Z`),
    // The one of WH01 is newer, which makes no difference.
    finishedAt: at(`2026-03-30T${time}:${warehouseCode === 'WH01' ? '30' : '00'}Z`),
  })),
);

export async function seedKpiDataset({ client }: DatabaseContext): Promise<void> {
  await client.warehouse.createMany({
    data: ['WH01', 'WH02', 'WH99'].map((warehouseCode) => ({
      warehouseCode,
      ...ours(warehouseCode === 'WH99'),
    })),
  });
  await client.warehouseTask.createMany({ data: TASKS });
  await client.warehouseOrder.createMany({ data: ORDERS });
  await client.storageBin.createMany({ data: BINS });
  await client.physicalStock.createMany({ data: STOCK });
  await client.stockDailyTotal.createMany({ data: DAILY_TOTALS });
  await client.deliveryOrder.createMany({ data: DELIVERIES });
  await client.syncRun.createMany({ data: RUNS });
}
