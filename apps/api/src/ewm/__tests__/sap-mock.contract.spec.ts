import { SAP_RESOURCES } from '../adapters/sap-resources';
import inboundDelivery from './fixtures/inbound-delivery.json';
import outboundDelivery from './fixtures/outbound-delivery.json';
import physicalStock from './fixtures/physical-stock.json';
import storageBin from './fixtures/storage-bin.json';
import storageTypes from './fixtures/storage-types.json';
import order from './fixtures/warehouse-order-confirmed.json';
import tasks from './fixtures/warehouse-tasks-confirmed.json';
import warehouses from './fixtures/warehouses.json';
import { startSapMock, type TestSapMock } from '../../../test/support/sap-mock';

type Json = Readonly<Record<string, unknown>>;

/** Invented records with the fields and types that SAP documents, for each entity set that we read. */
const SAMPLES: Readonly<Record<keyof typeof SAP_RESOURCES, Json | undefined>> = {
  warehouses: warehouses.value[0],
  storageTypes: storageTypes.value[0],
  storageBins: storageBin,
  warehouseOrders: order,
  warehouseTasks: tasks.value[0],
  physicalStock: physicalStock.value[0],
  inboundHeads: inboundDelivery,
  inboundItems: inboundDelivery._WhseInbDeliveryItem[0],
  outboundHeads: outboundDelivery,
  outboundItems: outboundDelivery._WhseOutbDeliveryOrderItem[0],
};

let sap: TestSapMock;

beforeAll(async () => {
  sap = await startSapMock(new Date('2026-03-18T11:00:00Z'));
});

afterAll(() => sap.close());

/**
 * The mock and the adapter are both ours, so they could agree on a field that SAP doesn't have. This
 * compares the mock with records whose fields come from SAP's documentation instead.
 */
it.each(Object.keys(SAMPLES) as (keyof typeof SAMPLES)[])(
  'the mock has the same fields and types as SAP for %s',
  async (name) => {
    const response = await fetch(`${sap.baseUrl}/${SAP_RESOURCES[name]}`);
    const { value } = (await response.json()) as { value: Json[] };
    const sample = SAMPLES[name] ?? {};

    expect(value.length).toBeGreaterThan(0);
    for (const record of value) {
      expect(problemsWith(record, sample)).toEqual([]);
    }
  },
);

function problemsWith(record: Json, sample: Json): string[] {
  return Object.entries(record).flatMap(([field, value]) => {
    if (!(field in sample)) {
      // An answer with a single record has the tag of the whole answer instead.
      return field === '@odata.etag' ? [] : [`${field} is not a field of SAP`];
    }
    const expected = sample[field];
    // Only dates are ever null, so nothing else may be null in the mock when the sample has a value.
    const isSame =
      value === null || expected === null
        ? isDateOrNull(value) && isDateOrNull(expected)
        : typeof value === typeof expected;
    return isSame
      ? []
      : [`${field} is ${JSON.stringify(value)}, not like ${JSON.stringify(expected)}`];
  });
}

function isDateOrNull(value: unknown): boolean {
  return value === null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value));
}
