import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createSapMock } from './server.ts';

const ROOT = '/sap/opu/odata4/sap';
const WAREHOUSES = `${ROOT}/api_warehouse_2/srvd_a2x/sap/warehouse/0001/Warehouse`;
const BINS = `${ROOT}/api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001/WarehouseStorageBin`;
const TASKS = `${ROOT}/api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder/0001/WarehouseTask`;
const ORDERS = TASKS.replace(/Task$/, 'Order');
const STOCK = `${ROOT}/api_whse_physstockprod/srvd_a2x/sap/whsephysicalstockproducts/0001/WarehousePhysicalStockProducts`;
const INBOUND = `${ROOT}/api_whse_inb_delivery_2/srvd_a2x/sap/warehouseinbounddelivery/0001/WhseInboundDeliveryHead`;

const HOUR = 3_600_000;

interface Collection {
  '@odata.context': string;
  '@odata.count'?: number;
  '@odata.nextLink'?: string;
  value: Record<string, unknown>[];
}

let time: number;
let mock: ReturnType<typeof createSapMock>;

beforeEach(() => {
  time = Date.parse('2026-03-18T11:00:00Z');
  mock = createSapMock({ size: 'small', maxPageSize: 100, now: () => new Date(time) });
});

afterEach(() => mock.close());

async function get(url: string, options: Record<string, string | number> = {}) {
  const query = Object.entries(options)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&');
  const response = await mock.inject({ method: 'GET', url: `${url}?${query}` });
  return { status: response.statusCode, body: response.json<Collection>() };
}

/** Resolves a link as a client does: relative to the address it came from. */
async function follow(link: string): Promise<Collection> {
  const { pathname, search } = new URL(link, `http://sap${BINS}`);
  const response = await mock.inject({ method: 'GET', url: pathname + search });
  return response.json();
}

async function values(url: string, options: Record<string, string | number> = {}) {
  const { status, body } = await get(url, options);
  expect(status).toBe(200);
  return body.value;
}

it('answers in the format of SAP', async () => {
  expect(await get(WAREHOUSES)).toEqual({
    status: 200,
    body: {
      '@odata.context': '$metadata#Warehouse',
      '@odata.metadataEtag': expect.any(String) as string,
      value: [{ EWMWarehouse: 'WH01' }, { EWMWarehouse: 'WH02' }],
    },
  });
});

it('sorts by key, or by $orderby and then by key', async () => {
  const byKey = await values(BINS, { $top: 100, $select: 'EWMStorageBin' });
  const descending = await values(BINS, { $top: 2, $orderby: 'EWMWarehouse desc,EWMStorageBin' });

  const codes = byKey.map(({ EWMStorageBin }) => EWMStorageBin);
  expect(codes).toEqual(codes.toSorted());
  expect(descending.map(({ EWMWarehouse }) => EWMWarehouse)).toEqual(['WH02', 'WH02']);
});

it('counts all matches, and returns those that $skip and $top ask for', async () => {
  const filter = "EWMWarehouse eq 'WH01' and EWMStorageType eq '9010'";
  const { body } = await get(BINS, { $filter: filter, $count: 'true', $top: 0 });
  const [first, second, third] = await values(BINS, { $top: 3 });

  expect(body).toMatchObject({ '@odata.count': 1, value: [] });
  expect(await values(BINS, { $skip: 1, $top: 2 })).toEqual([second, third]);
  expect(first).not.toEqual(second);
});

it('splits a long answer into linked pages that together are what $top asked for', async () => {
  const found: unknown[] = [];
  let next: string | undefined = `WarehouseStorageBin?$top=230&$skip=10&$select=EWMStorageBin`;
  const sizes: number[] = [];

  while (next) {
    const body: Collection = await follow(next);
    found.push(...body.value);
    sizes.push(body.value.length);
    next = body['@odata.nextLink'];
  }

  expect(sizes).toEqual([100, 100, 30]);
  expect(found.slice(0, 100)).toEqual(
    await values(BINS, { $skip: 10, $top: 100, $select: 'EWMStorageBin' }),
  );
  expect(found.slice(200)).toEqual(
    await values(BINS, { $skip: 210, $top: 30, $select: 'EWMStorageBin' }),
  );
});

it('returns only the selected fields', async () => {
  const [task] = await values(TASKS, { $top: 1, $select: 'WarehouseTask,WarehouseTaskStatus' });

  expect(Object.keys(task ?? {})).toEqual(['@odata.etag', 'WarehouseTask', 'WarehouseTaskStatus']);
});

it('expands the items of a delivery', async () => {
  const [delivery] = await values(INBOUND, {
    $top: 1,
    $select: 'EWMInboundDelivery',
    $expand: '_WhseInbDeliveryItem($select=EWMInboundDelivery,EWMInboundDeliveryItem)',
  });

  expect(delivery).toMatchObject({
    _WhseInbDeliveryItem: expect.arrayContaining([
      expect.objectContaining({
        EWMInboundDelivery: delivery?.EWMInboundDelivery,
        EWMInboundDeliveryItem: '10',
      }),
    ]) as unknown,
  });
});

it('confirms a task when its time has come, which changes its key', async () => {
  const open = { $filter: "WarehouseTaskStatus eq ''", $top: 1 };
  while ((await values(TASKS, open)).length === 0) {
    time += HOUR;
  }
  const [before] = await values(TASKS, open);
  time += 24 * HOUR;
  const [after] = await values(TASKS, {
    $filter: `EWMWarehouse eq '${String(before?.EWMWarehouse)}' and WarehouseTask eq '${String(before?.WarehouseTask)}'`,
  });

  expect(before).toMatchObject({
    WarehouseTaskItem: '0',
    WhseTaskConfUTCDateTime: null,
    ActualQuantityInBaseUnit: 0,
  });
  expect(after).toMatchObject({
    WarehouseTaskItem: '1',
    WarehouseTaskStatus: 'C',
    WhseTaskConfUTCDateTime: expect.any(String) as string,
    TargetQuantityInBaseUnit: before?.TargetQuantityInBaseUnit,
  });
});

it('has a time of confirmation for canceled tasks, which moved nothing', async () => {
  const canceled = await values(TASKS, { $filter: "WarehouseTaskStatus eq 'A'" });

  expect(canceled.length).toBeGreaterThan(10);
  for (const task of canceled) {
    expect(task).toMatchObject({
      WarehouseTaskItem: '0',
      WhseTaskConfUTCDateTime: expect.any(String) as string,
      ActualQuantityInBaseUnit: 0,
      DifferenceQuantityInBaseUnit: 0,
    });
  }
});

it('has canceled orders with and without a start, and only the first have a time of confirmation', async () => {
  const canceled = await values(ORDERS, { $filter: "WarehouseOrderStatus eq 'A'" });
  const { true: started = [], false: neverStarted = [] } = Object.groupBy(canceled, (order) =>
    String(order.WarehouseOrderStartDateTime !== null),
  );

  expect(started.length).toBeGreaterThan(0);
  expect(neverStarted.length).toBeGreaterThan(0);
  expect(started.every((order) => order.WhseOrderConfirmedDateTime !== null)).toBe(true);
  expect(neverStarted.every((order) => order.WhseOrderConfirmedDateTime === null)).toBe(true);
});

it('confirms some tasks later than their last change says, a few of them by more than 20 minutes', async () => {
  const lags: number[] = [];
  const confirmed = { $filter: "WarehouseTaskStatus eq 'C'", $top: 100 };
  for (let page = 0; page < 10; page += 1) {
    for (const task of await values(TASKS, { ...confirmed, $skip: page * 100 })) {
      const [confirmedAt, changedAt] = [
        task.WhseTaskConfUTCDateTime,
        task.WhseTaskLastChgUTCDateTime,
      ].map((value) => Date.parse(String(value)));
      lags.push(Number(confirmedAt) - Number(changedAt));
    }
  }

  const late = lags.filter((lag) => lag > 0);
  expect(Math.min(...lags)).toBe(0);
  expect(late.length).toBeGreaterThan(lags.length * 0.02);
  expect(late.length).toBeLessThan(lags.length * 0.12);
  expect(late.filter((lag) => lag > HOUR / 3).length).toBeGreaterThan(0);
});

it('calls a bin empty exactly when it has no stock', async () => {
  const filter = { $filter: "EWMWarehouse eq 'WH01'", $top: 100 };
  const stock = [
    ...(await values(STOCK, filter)),
    ...(await values(STOCK, { ...filter, $skip: 100 })),
  ];
  const occupied = new Set(stock.map(({ EWMStorageBin }) => EWMStorageBin));

  for (const bin of await values(BINS, filter)) {
    expect(bin.EWMStorageBinIsEmpty).toBe(!occupied.has(bin.EWMStorageBin));
  }
});

describe('errors', () => {
  it.each([
    ['an unknown option', '$search=x', "doesn't support $search"],
    ['an option that is there twice', '$top=1&$top=2', '$top is there twice'],
    ['an unknown field', '$select=Colour', '$select names Colour'],
    ['a bad number', '$top=-1', '$top must be a whole number'],
    ['a bad direction', '$orderby=EWMStorageBin%20up', '$orderby is not understood'],
    ['an unknown relation', '$expand=_Stock', 'can\'t expand "_Stock"'],
    // Only forms encode a space as "+". In an address it is a plus sign.
    ['a space sent as "+"', "$filter=EWMStorageBin+eq+'a'", 'EWMStorageBin+eq+'],
  ])('rejects %s', async (_, query, problem) => {
    const response = await mock.inject({ method: 'GET', url: `${BINS}?${query}` });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: { code: 'MOCK/BAD_REQUEST', message: expect.stringContaining(problem) as string },
    });
  });

  it('answers 404 in the format of OData for anything else', async () => {
    const { status, body } = await get(`${ROOT}/api_unknown`);

    expect(status).toBe(404);
    expect(body).toHaveProperty('error.code', 'MOCK/NOT_FOUND');
  });

  it('ignores the parameters that SAP itself has', async () => {
    expect((await get(WAREHOUSES, { 'sap-client': 100 })).status).toBe(200);
  });
});
