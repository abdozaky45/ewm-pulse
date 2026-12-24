import type { SapEwmPort } from '../../../src/ewm';
import type { DatabaseContext } from '../../../src/shared/database/database-context';
import type { SyncEntity } from '../../../src/sync';
import { collect } from '../../support/collect';

type Row = Readonly<Record<string, unknown>>;

/** What every synced table has besides the fields of the record. */
const OUR_COLUMNS = ['id', 'contentHash', 'firstSeenAt', 'lastSeenAt', 'deletedAt'];

/** Everything that we have stored of an entity and that SAP still has, in a form that can be compared. */
export async function storedRecords(
  { client }: DatabaseContext,
  entity: SyncEntity,
): Promise<string[]> {
  const live = { where: { deletedAt: null } };
  const read: Readonly<Record<SyncEntity, () => PromiseLike<Row[]>>> = {
    warehouses: () => client.warehouse.findMany(live),
    storageTypes: () => client.storageType.findMany(live),
    storageBins: () => client.storageBin.findMany(live),
    warehouseOrders: () => client.warehouseOrder.findMany(live),
    warehouseTasks: () => client.warehouseTask.findMany(live),
    physicalStock: () => client.physicalStock.findMany(live),
    deliveryOrders: () =>
      client.deliveryOrder.findMany({
        ...live,
        include: { items: { omit: { id: true, deliveryOrderId: true } } },
      }),
  };
  const rows = await read[entity]();
  return comparable(
    rows.map((row) =>
      Object.fromEntries(Object.entries(row).filter(([column]) => !OUR_COLUMNS.includes(column))),
    ),
  );
}

/** Everything that SAP has of an entity at this moment, in the same form. */
export async function sapRecords(sap: SapEwmPort, entity: SyncEntity): Promise<string[]> {
  const warehouses = await collect(sap.listWarehouses());
  if (entity === 'warehouses') {
    return comparable(warehouses);
  }
  const records: object[] = [];
  for (const { warehouseCode } of warehouses) {
    records.push(...(await readFrom(sap, entity, warehouseCode)));
  }
  return comparable(records);
}

async function readFrom(
  sap: SapEwmPort,
  entity: Exclude<SyncEntity, 'warehouses'>,
  warehouseCode: string,
): Promise<object[]> {
  const query = { warehouseCode };
  switch (entity) {
    case 'storageTypes':
      return collect(sap.listStorageTypes(query));
    case 'storageBins':
      return collect(sap.listStorageBins(query));
    case 'warehouseOrders':
      return collect(sap.listWarehouseOrders(query));
    case 'warehouseTasks':
      return (await collect(sap.listWarehouseTasks(query))).map(
        ({ source, destination, ...task }) => ({
          ...task,
          sourceStorageTypeCode: source.storageTypeCode,
          sourceBinCode: source.binCode,
          destinationStorageTypeCode: destination.storageTypeCode,
          destinationBinCode: destination.binCode,
        }),
      );
    case 'physicalStock':
      return (await collect(sap.listPhysicalStock(query))).map(({ expiresOn, ...stock }) => ({
        ...stock,
        expiresOn: expiresOn && new Date(expiresOn),
      }));
    case 'deliveryOrders':
      return [
        ...(await collect(sap.listDeliveryOrders({ ...query, direction: 'inbound' }))),
        ...(await collect(sap.listDeliveryOrders({ ...query, direction: 'outbound' }))),
      ];
  }
}

/** What only one of them has. Few of it, because Jest takes minutes to compare thousands of lines. */
export function differences(stored: readonly string[], expected: readonly string[]) {
  const only = (these: readonly string[], those: readonly string[]) => {
    const known = new Set(those);
    return these.filter((record) => !known.has(record)).slice(0, 2);
  };
  return {
    surplus: stored.length - expected.length,
    onlyStored: only(stored, expected),
    onlyInSap: only(expected, stored),
  };
}

/** One line per record, because neither the records nor their fields have an order. */
function comparable(records: readonly object[]): string[] {
  return records.map((record) => JSON.stringify(plain(record))).toSorted();
}

function plain(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return comparable(value as object[]);
  }
  if (value !== null && typeof value === 'object') {
    // A Decimal of Prisma. The domain has plain numbers.
    if ('toNumber' in value && typeof value.toNumber === 'function') {
      return (value.toNumber as () => number)();
    }
    const entries = Object.entries(value).map(([key, field]) => [key, plain(field)] as const);
    return Object.fromEntries(entries.toSorted(([a], [b]) => (a < b ? -1 : 1)));
  }
  return value;
}
