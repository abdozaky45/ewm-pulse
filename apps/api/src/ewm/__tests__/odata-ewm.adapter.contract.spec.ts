import { Logger } from '@nestjs/common';

import { ODataEwmAdapter, type ODataEwmAdapterOptions } from '../adapters/odata-ewm.adapter';
import { SAP_RESOURCES } from '../adapters/sap-resources';
import type { DeliveryDirection } from '../domain/delivery-order';
import { AppError } from '../../shared/errors/app-error';
import { collect } from '../../../test/support/collect';
import { InMemoryEwmAdapter } from '../../../test/support/in-memory-ewm.adapter';
import { startSapMock, type TestSapMock } from '../../../test/support/sap-mock';

const MINUTE = 60_000;
/** A Wednesday, when the warehouses are busy. */
const NOW = new Date('2026-03-18T12:00:00Z');
const WAREHOUSE = { warehouseCode: 'WH01' };

let sap: TestSapMock;

beforeAll(async () => {
  Logger.overrideLogger(false);
  sap = await startSapMock(NOW);
});

beforeEach(() => {
  sap.now = NOW;
  sap.intercept = undefined;
  sap.requests.length = 0;
});

afterAll(() => sap.close());

function adapterWith(options: Partial<ODataEwmAdapterOptions> = {}): ODataEwmAdapter {
  return new ODataEwmAdapter({
    name: 'mock',
    baseUrl: sap.baseUrl,
    auth: { kind: 'none' },
    pageSize: 250,
    sleep: () => Promise.resolve(),
    ...options,
  });
}

/** Asks the mock directly, past the adapter. */
async function countInSap(resource: string, filter: string): Promise<number> {
  const query = `$count=true&$top=0&$filter=${encodeURIComponent(filter)}`;
  const response = await fetch(`${sap.baseUrl}/${resource}?${query}`);
  const body = (await response.json()) as { '@odata.count': number };
  return body['@odata.count'];
}

async function errorOf(promise: Promise<unknown>): Promise<AppError> {
  const error: unknown = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof AppError)) {
    throw new Error('expected an AppError', { cause: error });
  }
  return error;
}

describe('reading everything', () => {
  it('finds the warehouses', async () => {
    expect(await collect(adapterWith().listWarehouses())).toEqual([
      { warehouseCode: 'WH01' },
      { warehouseCode: 'WH02' },
    ]);
  });

  it('gets every task of one warehouse exactly once, over many pages', async () => {
    const tasks = await collect(adapterWith().listWarehouseTasks(WAREHOUSE));

    expect(tasks).toHaveLength(
      await countInSap(SAP_RESOURCES.warehouseTasks, "EWMWarehouse eq 'WH01'"),
    );
    expect(tasks.length).toBeGreaterThan(500);
    expect(new Set(tasks.map(({ taskNumber }) => taskNumber)).size).toBe(tasks.length);
    expect(new Set(tasks.map(({ warehouseCode }) => warehouseCode))).toEqual(new Set(['WH01']));
    // Both ways of paging were needed.
    expect(sap.requests.some((url) => url.includes('$skiptoken='))).toBe(true);
    expect(sap.requests.some((url) => url.includes('$skip=250'))).toBe(true);
  });

  it('gets every task although SAP sends short pages without a link to the next one', async () => {
    const expected = await collect(adapterWith().listWarehouseTasks(WAREHOUSE));
    sap.requests.length = 0;
    // The mock takes the smaller number for our own wish, so it sees no reason for a link.
    sap.intercept = (request) => {
      request.url = request.url?.replace('$top=250', '$top=90');
      return false;
    };

    expect(await collect(adapterWith().listWarehouseTasks(WAREHOUSE))).toEqual(expected);
    expect(sap.requests.some((url) => url.includes('$skiptoken='))).toBe(false);
  });

  it('gets the storage types, bins, orders, stock and deliveries of one warehouse', async () => {
    const adapter = adapterWith();
    const inWarehouse = "EWMWarehouse eq 'WH01'";
    const [types, bins, orders, stock, inbound, outbound] = await Promise.all([
      collect(adapter.listStorageTypes(WAREHOUSE)),
      collect(adapter.listStorageBins(WAREHOUSE)),
      collect(adapter.listWarehouseOrders(WAREHOUSE)),
      collect(adapter.listPhysicalStock(WAREHOUSE)),
      collect(adapter.listDeliveryOrders({ ...WAREHOUSE, direction: 'inbound' })),
      collect(adapter.listDeliveryOrders({ ...WAREHOUSE, direction: 'outbound' })),
    ]);

    expect(types).toHaveLength(await countInSap(SAP_RESOURCES.storageTypes, inWarehouse));
    expect(bins).toHaveLength(await countInSap(SAP_RESOURCES.storageBins, inWarehouse));
    expect(orders).toHaveLength(await countInSap(SAP_RESOURCES.warehouseOrders, inWarehouse));
    expect(stock).toHaveLength(await countInSap(SAP_RESOURCES.physicalStock, inWarehouse));
    expect(inbound).toHaveLength(await countInSap(SAP_RESOURCES.inboundHeads, inWarehouse));
    expect(outbound).toHaveLength(await countInSap(SAP_RESOURCES.outboundHeads, inWarehouse));
    for (const { items } of [...inbound, ...outbound]) {
      expect(items.length).toBeGreaterThan(0);
    }
  });

  it('understands every code that the mock uses', async () => {
    const adapter = adapterWith();
    const tasks = await collect(adapter.listWarehouseTasks(WAREHOUSE));
    const orders = await collect(adapter.listWarehouseOrders(WAREHOUSE));

    expect(new Set(tasks.map(({ type }) => type))).toEqual(
      new Set(['putaway', 'picking', 'internalMovement']),
    );
    for (const statuses of [tasks, orders].map((all) => all.map(({ status }) => status))) {
      expect(statuses).toEqual(expect.arrayContaining(['confirmed', 'canceled']));
      expect(statuses).not.toContain('unknown');
    }
  });

  it('treats a quote in a value as text', async () => {
    const tasks = adapterWith().listWarehouseTasks({
      warehouseCode: "X' or EWMWarehouse eq 'WH01",
    });

    expect(await collect(tasks)).toEqual([]);
  });
});

describe('reading only changes', () => {
  it('sees an open task again when it is confirmed, under the same number', async () => {
    const adapter = adapterWith();
    const before = await collect(adapter.listWarehouseTasks(WAREHOUSE));
    // Long enough for the orders that are late.
    sap.now = new Date(NOW.getTime() + 24 * 60 * MINUTE);
    const changed = await collect(adapter.listWarehouseTasks({ ...WAREHOUSE, changedSince: NOW }));

    const open = before.filter(({ status }) => status === 'open').map((it) => it.taskNumber);
    const confirmed = changed
      .filter(({ status }) => status === 'confirmed')
      .map((it) => it.taskNumber);
    expect(open.length).toBeGreaterThan(0);
    expect(confirmed).toEqual(expect.arrayContaining(open));
    expect(changed.length).toBeLessThan(before.length / 5);
  });

  describe('of work that was finished later than its last change', () => {
    /** A time after the last change of a task, and before its confirmation. */
    async function findLateTask() {
      const tasks = await collect(adapterWith().listWarehouseTasks(WAREHOUSE));
      const late = tasks.find(
        ({ changedAt, confirmedAt }) =>
          confirmedAt && confirmedAt.getTime() - changedAt.getTime() > 20 * MINUTE,
      );
      if (!late?.confirmedAt) {
        throw new Error('The mock has no such task');
      }
      return {
        taskNumber: late.taskNumber,
        changedSince: new Date(late.confirmedAt.getTime() - 5 * MINUTE),
      };
    }

    it('finds the task, and every other one only once', async () => {
      const { taskNumber, changedSince } = await findLateTask();

      const tasks = await collect(adapterWith().listWarehouseTasks({ ...WAREHOUSE, changedSince }));

      const numbers = tasks.map((task) => task.taskNumber);
      expect(numbers).toContain(taskNumber);
      expect(new Set(numbers).size).toBe(numbers.length);
    });

    it('needs the second request for it', async () => {
      const { taskNumber, changedSince } = await findLateTask();
      sap.intercept = (request, response) => {
        const isSecond = request.url?.includes(encodeURIComponent('WhseTaskConfUTCDateTime ge'));
        if (isSecond) {
          response.setHeader('Content-Type', 'application/json').end('{"value":[]}');
        }
        return isSecond ?? false;
      };

      const tasks = await collect(adapterWith().listWarehouseTasks({ ...WAREHOUSE, changedSince }));

      expect(tasks.length).toBeGreaterThan(0);
      expect(tasks.map((task) => task.taskNumber)).not.toContain(taskNumber);
    });
  });

  it('knows when work was canceled', async () => {
    const adapter = adapterWith();
    const tasks = await collect(adapter.listWarehouseTasks(WAREHOUSE));
    const canceled = tasks.filter(({ status }) => status === 'canceled');

    expect(canceled.length).toBeGreaterThan(0);
    expect(canceled.every((it) => it.canceledAt && !it.confirmedAt)).toBe(true);
  });

  it.each<DeliveryDirection>(['inbound', 'outbound'])(
    'finds an %s delivery of which only an item changed, and only once',
    async (direction) => {
      const adapter = adapterWith();
      const all = await collect(adapter.listDeliveryOrders({ ...WAREHOUSE, direction }));
      const changedSince = new Date(NOW.getTime() - 48 * 60 * MINUTE);
      sap.requests.length = 0;

      const changed = await collect(
        adapter.listDeliveryOrders({ ...WAREHOUSE, direction, changedSince }),
      );

      const numbers = changed.map(({ deliveryNumber }) => deliveryNumber);
      const expected = all.filter(({ changedAt }) => changedAt >= changedSince);
      expect(numbers.toSorted()).toEqual(expected.map((it) => it.deliveryNumber).toSorted());
      expect(sap.requests.some((url) => url.includes(encodeURIComponent(' or ')))).toBe(true);
    },
  );
});

describe('when something goes wrong', () => {
  it('gets the whole list although SAP fails now and then', async () => {
    const expected = await collect(adapterWith().listWarehouseTasks(WAREHOUSE));
    let requests = 0;
    sap.intercept = (_request, response) => {
      requests += 1;
      if (requests % 3 === 0) {
        return false;
      }
      response.writeHead(requests % 3 === 1 ? 503 : 429, { 'Retry-After': '1' }).end('Busy');
      return true;
    };

    expect(await collect(adapterWith().listWarehouseTasks(WAREHOUSE))).toEqual(expected);
  });

  it('says why SAP rejected a request, but only in the log', async () => {
    const adapter = adapterWith({ baseUrl: `${sap.baseUrl}/wrong` });

    const error = await errorOf(collect(adapter.listWarehouses()));

    expect(error).toMatchObject({
      kind: 'unavailable',
      code: 'SAP_SERVICE_NOT_FOUND',
      diagnostics: { sapCode: 'MOCK/NOT_FOUND', sapMessage: 'The mock has no such resource' },
    });
  });

  it('reports a system that is not there', async () => {
    const adapter = adapterWith({ baseUrl: 'http://127.0.0.1:1', maxAttempts: 2 });

    expect((await errorOf(collect(adapter.listWarehouses()))).code).toBe('SAP_UNREACHABLE');
    expect((await errorOf(adapter.checkConnection())).code).toBe('SAP_UNREACHABLE');
  });

  it('reports a system that answers too slowly', async () => {
    sap.intercept = () => true;
    const adapter = adapterWith({ timeoutMs: 50, maxAttempts: 1 });

    expect((await errorOf(collect(adapter.listWarehouses()))).code).toBe('SAP_TIMEOUT');
  });

  it('never sends more than two requests at once, whoever asks', async () => {
    const adapter = adapterWith();
    let [running, peak] = [0, 0];
    sap.intercept = (_request, response) => {
      running += 1;
      peak = Math.max(peak, running);
      setTimeout(() => {
        running -= 1;
        response.setHeader('Content-Type', 'application/json').end('{"value":[]}');
      }, 20);
      return true;
    };

    await Promise.all([
      collect(adapter.listWarehouseTasks({ ...WAREHOUSE, changedSince: NOW })),
      collect(adapter.listStorageBins(WAREHOUSE)),
      collect(adapter.listPhysicalStock(WAREHOUSE)),
      collect(adapter.listWarehouses()),
      adapter.checkConnection(),
    ]);

    expect(peak).toBe(2);
  });

  it('does not count the wait for other requests as the time that SAP took', async () => {
    const adapter = adapterWith({ maxConcurrentRequests: 1 });
    let requests = 0;
    sap.intercept = (_request, response) => {
      requests += 1;
      setTimeout(
        () => response.setHeader('Content-Type', 'application/json').end('{"value":[]}'),
        requests === 1 ? 300 : 0,
      );
      return true;
    };

    const slow = collect(adapter.listWarehouses());
    const latency = await adapter.checkConnection();
    await slow;

    expect(latency).toBeLessThan(250);
  });

  it('checks the connection with one small request, without trying again', async () => {
    await adapterWith().checkConnection();
    expect(sap.requests).toHaveLength(1);

    sap.intercept = (_request, response) => {
      response.writeHead(503).end();
      return true;
    };
    expect((await errorOf(adapterWith().checkConnection())).code).toBe('SAP_UNAVAILABLE');
    expect(sap.requests).toHaveLength(2);
  });
});

describe('signing in', () => {
  const headersSent = async (auth: ODataEwmAdapterOptions['auth']) => {
    let headers: NodeJS.Dict<string | string[]> = {};
    sap.intercept = (request) => {
      headers = request.headers;
      return false;
    };
    await adapterWith({ auth }).checkConnection();
    return headers;
  };

  it('sends the key as the sandbox wants it', async () => {
    expect(await headersSent({ kind: 'apiKey', key: 'test-key' })).toHaveProperty(
      'apikey',
      'test-key',
    );
  });

  it('sends a name and password as real systems want them', async () => {
    const headers = await headersSent({ kind: 'basic', username: 'reader', password: 'pässword' });

    const [scheme, credentials = ''] = String(headers.authorization).split(' ');
    expect(scheme).toBe('Basic');
    expect(Buffer.from(credentials, 'base64').toString()).toBe('reader:pässword');
  });

  it('sends nothing when nothing is needed', async () => {
    const headers = await headersSent({ kind: 'none' });

    expect(headers).not.toHaveProperty('apikey');
    expect(headers).not.toHaveProperty('authorization');
  });

  it('does not take the key to another address', async () => {
    const other = await startSapMock(NOW);
    sap.intercept = (_request, response) => {
      response.writeHead(302, { Location: `${other.baseUrl}/sign-in` }).end();
      return true;
    };

    const adapter = adapterWith({ auth: { kind: 'apiKey', key: 'test-key' } });
    const error = await errorOf(collect(adapter.listWarehouses()));
    await other.close();

    expect(error.code).toBe('SAP_RESPONSE_INVALID');
    expect(other.requests).toEqual([]);
  });

  it('keeps the key out of errors', async () => {
    sap.intercept = (_request, response) => {
      response.writeHead(401).end('{"fault":{"faultstring":"Invalid ApiKey"}}');
      return true;
    };

    const adapter = adapterWith({ auth: { kind: 'apiKey', key: 'test-key' } });
    const { code, message, diagnostics } = await errorOf(adapter.checkConnection());

    expect(code).toBe('SAP_ACCESS_DENIED');
    expect(JSON.stringify([message, diagnostics])).not.toContain('test-key');
  });
});

/** What is found by a second request comes last, so the order can differ. */
function sorted<Key extends string, T extends Readonly<Record<Key, string>>>(
  records: readonly T[],
  key: Key,
): T[] {
  return records.toSorted((a, b) => a[key].localeCompare(b[key]));
}

/** Whatever a unit test proves with the in-memory adapter must also hold for the real one. */
describe('the in-memory adapter', () => {
  it('answers like the OData adapter', async () => {
    const odata = adapterWith();
    const later = new Date(NOW.getTime() - 24 * 60 * MINUTE);
    const [inbound, outbound] = await Promise.all([
      collect(odata.listDeliveryOrders({ ...WAREHOUSE, direction: 'inbound' })),
      collect(odata.listDeliveryOrders({ ...WAREHOUSE, direction: 'outbound' })),
    ]);
    const memory = new InMemoryEwmAdapter({
      warehouses: await collect(odata.listWarehouses()),
      storageTypes: await collect(odata.listStorageTypes(WAREHOUSE)),
      storageBins: await collect(odata.listStorageBins(WAREHOUSE)),
      warehouseOrders: await collect(odata.listWarehouseOrders(WAREHOUSE)),
      warehouseTasks: await collect(odata.listWarehouseTasks(WAREHOUSE)),
      physicalStock: await collect(odata.listPhysicalStock(WAREHOUSE)),
      deliveryOrders: [...inbound, ...outbound],
    });

    for (const query of [WAREHOUSE, { ...WAREHOUSE, changedSince: later }]) {
      const answers = await Promise.all(
        [memory, odata].map(async (adapter) => ({
          warehouses: await collect(adapter.listWarehouses()),
          types: await collect(adapter.listStorageTypes(query)),
          bins: await collect(adapter.listStorageBins(query)),
          orders: sorted(await collect(adapter.listWarehouseOrders(query)), 'orderNumber'),
          tasks: sorted(await collect(adapter.listWarehouseTasks(query)), 'taskNumber'),
          stock: await collect(adapter.listPhysicalStock(query)),
          deliveries: sorted(
            await collect(adapter.listDeliveryOrders({ ...query, direction: 'outbound' })),
            'deliveryNumber',
          ),
        })),
      );
      expect(answers[0]).toEqual(answers[1]);
      expect(answers[0]?.tasks.length).toBeGreaterThan(0);
    }
  });
});
