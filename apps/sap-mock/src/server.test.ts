import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createSapMock } from './server.ts';

const ROOT = '/sap/opu/odata4/sap';
const WAREHOUSES = `${ROOT}/api_warehouse_2/srvd_a2x/sap/warehouse/0001/Warehouse`;
const BINS = `${ROOT}/api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001/WarehouseStorageBin`;
const TASKS = `${ROOT}/api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder/0001/WarehouseTask`;
const STOCK = `${ROOT}/api_whse_physstockprod/srvd_a2x/sap/whsephysicalstockproducts/0001/WarehousePhysicalStockProducts`;
const INBOUND = `${ROOT}/api_whse_inb_delivery_2/srvd_a2x/sap/warehouseinbounddelivery/0001/WhseInboundDeliveryHead`;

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
  const [before] = await values(TASKS, { $filter: "WarehouseTaskStatus eq ''", $top: 1 });
  time += 24 * 3_600_000;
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
    WhseTaskLastChgUTCDateTime: after?.WhseTaskConfUTCDateTime,
    TargetQuantityInBaseUnit: before?.TargetQuantityInBaseUnit,
  });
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
