import { failureFromResponse, parseJson } from '../adapters/odata/sap-failure';
import { type ODataQuery, since, toQueryString } from '../adapters/odata/odata-query';
import { SAP_RESOURCES } from '../adapters/sap-resources';

type Json = Readonly<Record<string, unknown>>;

interface EntitySet {
  readonly key: readonly string[];
  /** The field for "changed since". */
  readonly changedAt?: string;
  /** The field for "confirmed or canceled since". */
  readonly finishedAt?: string;
}

export const ENTITY_SETS: Readonly<Record<keyof typeof SAP_RESOURCES, EntitySet>> = {
  warehouses: { key: ['EWMWarehouse'] },
  storageTypes: { key: ['EWMWarehouse', 'EWMStorageType'] },
  storageBins: {
    key: ['EWMWarehouse', 'EWMStorageBin'],
    changedAt: 'EWMStorageBinLastChgDateTime',
  },
  warehouseOrders: {
    key: ['EWMWarehouse', 'WarehouseOrder'],
    changedAt: 'WhseOrderLastChgUTCDateTime',
    finishedAt: 'WhseOrderConfirmedDateTime',
  },
  warehouseTasks: {
    key: ['EWMWarehouse', 'WarehouseTask', 'WarehouseTaskItem'],
    changedAt: 'WhseTaskLastChgUTCDateTime',
    finishedAt: 'WhseTaskConfUTCDateTime',
  },
  physicalStock: { key: ['ParentHandlingUnitUUID', 'StockItemUUID'] },
  inboundHeads: { key: ['EWMInboundDelivery'], changedAt: 'EWMDelivLastChangeUTCDateTime' },
  inboundItems: {
    key: ['EWMInboundDelivery', 'EWMInboundDeliveryItem'],
    changedAt: 'EWMDelivLastChangeUTCDateTime',
  },
  outboundHeads: {
    key: ['EWMOutboundDeliveryOrder'],
    changedAt: 'EWMDelivLastChangeUTCDateTime',
  },
  outboundItems: {
    key: ['EWMOutboundDeliveryOrder', 'EWMOutboundDeliveryOrderItem'],
    changedAt: 'EWMDelivLastChangeUTCDateTime',
  },
};

/** `works`, `wrong` when SAP accepts the option and answers something else, or why we can't tell. */
export type Verdict = 'works' | 'wrong' | 'too few records' | 'no such field' | '-' | Rejection;
type Rejection = `rejected: ${string}`;

export interface Probe {
  /** `undefined` when the entity set can be read. */
  readonly refusal: Rejection | undefined;
  readonly records: readonly Json[];
  readonly orderBy: Verdict;
  readonly paging: Verdict;
  readonly changedSince: Verdict;
  readonly finishedSince: Verdict;
}

type Ask = (query: ODataQuery) => Promise<readonly Json[] | Rejection>;

const SAMPLE_SIZE = 20;
const FAR_FUTURE = new Date('2999-01-01T00:00:00Z');

/** Tries one query option after the other, because a request with all of them doesn't say which one fails. */
export async function probeEntitySet(
  baseUrl: string,
  name: keyof typeof SAP_RESOURCES,
  headers: Readonly<Record<string, string>> = {},
): Promise<Probe> {
  const { key, changedAt, finishedAt } = ENTITY_SETS[name];
  const ask: Ask = async (query) => {
    const url = `${baseUrl}/${SAP_RESOURCES[name]}?${toQueryString(query)}`;
    const response = await fetch(url, {
      headers: { Accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(30_000),
      redirect: 'manual',
    });
    const text = await response.text();
    if (response.ok) {
      return (parseJson(text) as { value: Json[] }).value;
    }
    const { status, sapCode, sapMessage } =
      failureFromResponse(response, text, {}).error.diagnostics ?? {};
    return `rejected: ${[status, sapCode, sapMessage].filter(Boolean).join(' ')}`;
  };

  const records = await ask({ top: SAMPLE_SIZE });
  if (typeof records === 'string') {
    const unknown = { orderBy: '-', paging: '-', changedSince: '-', finishedSince: '-' } as const;
    return { refusal: records, records: [], ...unknown };
  }
  return {
    refusal: undefined,
    records,
    orderBy: await probeOrderBy(ask, key),
    paging: await probePaging(ask, key),
    changedSince: await probeSince(ask, changedAt),
    finishedSince: await probeSince(ask, finishedAt),
  };
}

async function probeOrderBy(ask: Ask, key: readonly string[]): Promise<Verdict> {
  const up = await ask({ orderBy: key, top: SAMPLE_SIZE });
  const down = await ask({ orderBy: key.map((field) => `${field} desc`), top: SAMPLE_SIZE });
  if (typeof up === 'string' || typeof down === 'string') {
    return typeof up === 'string' ? up : (down as Rejection);
  }
  if (up.length < 2) {
    return 'too few records';
  }
  const isRising = (records: readonly Json[]) =>
    records.every((record, index) => index === 0 || compare(records[index - 1], record, key) < 0);
  return isRising(up) && isRising(down.toReversed()) ? 'works' : 'wrong';
}

async function probePaging(ask: Ask, key: readonly string[]): Promise<Verdict> {
  const both = await ask({ orderBy: key, top: 4 });
  const second = await ask({ orderBy: key, top: 2, skip: 2 });
  if (typeof both === 'string' || typeof second === 'string') {
    return typeof both === 'string' ? both : (second as Rejection);
  }
  if (both.length < 3) {
    return 'too few records';
  }
  const keysOf = (records: readonly Json[]) =>
    JSON.stringify(records.map((record) => key.map((field) => record[field])));
  return both.length <= 4 && keysOf(second) === keysOf(both.slice(2)) ? 'works' : 'wrong';
}

/** The last change must be found when asking from that very second, and nothing from the far future. */
async function probeSince(ask: Ask, field: string | undefined): Promise<Verdict> {
  if (field === undefined) {
    return 'no such field';
  }
  const sample = await ask({ top: 200, select: [field] });
  if (typeof sample === 'string') {
    return sample;
  }
  const times = sample.map((record) => Date.parse(String(record[field]))).filter(Number.isFinite);
  if (times.length === 0) {
    return 'too few records';
  }
  const latest = Math.max(...times);

  const recent = await ask({ filter: since(field, new Date(latest)), top: 200, select: [field] });
  const none = await ask({ filter: since(field, FAR_FUTURE), top: 1 });
  if (typeof recent === 'string' || typeof none === 'string') {
    return typeof recent === 'string' ? recent : (none as Rejection);
  }
  const isRecent = recent.every((record) => Date.parse(String(record[field])) >= latest);
  return isRecent && recent.length > 0 && none.length === 0 ? 'works' : 'wrong';
}

function compare(a: Json | undefined, b: Json, key: readonly string[]): number {
  for (const field of key) {
    const [left, right] = [String(a?.[field]), String(b[field])];
    if (left !== right) {
      return left < right ? -1 : 1;
    }
  }
  return 0;
}
