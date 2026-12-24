import type {
  DeliveryOrder,
  PhysicalStock,
  StorageBin,
  StorageType,
  Warehouse,
  WarehouseOrder,
  WarehouseTask,
} from '../../ewm';

/** Our copy of one kind of record. */
export interface RecordStore<T> {
  /**
   * Writes what is new or has changed, and notes that all of them were seen. All records must be of the same
   * warehouse. Doing it twice changes nothing.
   *
   * @returns how many were written.
   */
  save(records: readonly T[], seenAt: Date): Promise<number>;

  /**
   * Marks everything as deleted that was not saved with this `seenAt`. Only right after a full sync.
   *
   * @param warehouseCode `null` for all warehouses.
   * @returns how many were marked.
   */
  removeUnseen(warehouseCode: string | null, seenAt: Date): Promise<number>;

  /** Without the deleted ones. */
  count(): Promise<number>;
}

export interface WarehouseStore extends RecordStore<Warehouse> {
  /** Of the warehouses that SAP still has. */
  listCodes(): Promise<string[]>;
}

export interface PhysicalStockStore extends RecordStore<PhysicalStock> {
  /** Adds the current stock to the history. */
  takeSnapshot(warehouseCode: string, takenAt: Date): Promise<void>;
  removeSnapshotsBefore(warehouseCode: string, time: Date): Promise<void>;
}

export abstract class RecordStores {
  abstract readonly warehouses: WarehouseStore;
  abstract readonly storageTypes: RecordStore<StorageType>;
  abstract readonly storageBins: RecordStore<StorageBin>;
  abstract readonly warehouseOrders: RecordStore<WarehouseOrder>;
  abstract readonly warehouseTasks: RecordStore<WarehouseTask>;
  abstract readonly physicalStock: PhysicalStockStore;
  abstract readonly deliveryOrders: RecordStore<DeliveryOrder>;
}
