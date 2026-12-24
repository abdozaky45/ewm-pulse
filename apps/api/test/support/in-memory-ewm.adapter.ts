import {
  type ChangedSinceQuery,
  type DeliveryOrder,
  type DeliveryQuery,
  type Pages,
  type PhysicalStock,
  SapEwmPort,
  type SapSource,
  type StorageBin,
  type StorageType,
  type Warehouse,
  type WarehouseOrder,
  type WarehouseQuery,
  type WarehouseTask,
} from '../../src/ewm';

export interface EwmRecords {
  readonly warehouses?: readonly Warehouse[];
  readonly storageTypes?: readonly StorageType[];
  readonly storageBins?: readonly StorageBin[];
  readonly warehouseOrders?: readonly WarehouseOrder[];
  readonly warehouseTasks?: readonly WarehouseTask[];
  readonly physicalStock?: readonly PhysicalStock[];
  readonly deliveryOrders?: readonly DeliveryOrder[];
}

const RECORDS_PER_PAGE = 100;

/** SAP for unit tests: answers with the given records. A contract test proves that it acts like the real adapter. */
export class InMemoryEwmAdapter extends SapEwmPort {
  readonly source: SapSource = { adapter: 'in-memory', host: 'localhost' };
  /** Set it to make every call fail with this error. */
  failure: Error | undefined;

  constructor(private readonly records: EwmRecords = {}) {
    super();
  }

  checkConnection(): Promise<number> {
    return this.failure ? Promise.reject(this.failure) : Promise.resolve(1);
  }

  listWarehouses(): Pages<Warehouse> {
    return this.pages(this.records.warehouses);
  }

  listStorageTypes({ warehouseCode }: WarehouseQuery): Pages<StorageType> {
    return this.pages(this.records.storageTypes, (it) => it.warehouseCode === warehouseCode);
  }

  listStorageBins(query: ChangedSinceQuery): Pages<StorageBin> {
    return this.pages(this.records.storageBins, matches(query));
  }

  listWarehouseOrders(query: ChangedSinceQuery): Pages<WarehouseOrder> {
    return this.pages(this.records.warehouseOrders, matches(query));
  }

  listWarehouseTasks(query: ChangedSinceQuery): Pages<WarehouseTask> {
    return this.pages(this.records.warehouseTasks, matches(query));
  }

  listPhysicalStock({ warehouseCode }: WarehouseQuery): Pages<PhysicalStock> {
    return this.pages(this.records.physicalStock, (it) => it.warehouseCode === warehouseCode);
  }

  listDeliveryOrders({ direction, ...query }: DeliveryQuery): Pages<DeliveryOrder> {
    const isMatch = matches(query);
    return this.pages(
      this.records.deliveryOrders,
      (it) => it.direction === direction && isMatch(it),
    );
  }

  private async *pages<T>(
    records: readonly T[] = [],
    isWanted: (record: T) => boolean = () => true,
  ): AsyncGenerator<readonly T[], void, undefined> {
    await this.checkConnection();
    const wanted = records.filter(isWanted);
    for (let start = 0; start < wanted.length; start += RECORDS_PER_PAGE) {
      yield wanted.slice(start, start + RECORDS_PER_PAGE);
    }
  }
}

interface Changeable {
  readonly warehouseCode: string;
  readonly changedAt: Date | null;
  readonly confirmedAt?: Date | null;
  readonly canceledAt?: Date | null;
}

function matches({ warehouseCode, changedSince }: ChangedSinceQuery) {
  return ({ changedAt, confirmedAt, canceledAt, ...record }: Changeable) =>
    record.warehouseCode === warehouseCode &&
    (!changedSince ||
      [changedAt, confirmedAt, canceledAt].some((time) => time && time >= changedSince));
}
