import type { DeliveryDirection, DeliveryOrder } from '../domain/delivery-order';
import type { PhysicalStock } from '../domain/physical-stock';
import type { StorageBin } from '../domain/storage-bin';
import type { StorageType } from '../domain/storage-type';
import type { Warehouse } from '../domain/warehouse';
import type { WarehouseOrder } from '../domain/warehouse-order';
import type { WarehouseTask } from '../domain/warehouse-task';

/** One page after the other, each fetched only when it is asked for. No page is empty. */
export type Pages<T> = AsyncIterable<readonly T[]>;

export interface WarehouseQuery {
  readonly warehouseCode: string;
}

/**
 * Asks only for what changed at `changedSince` or later. Pass a time shortly before the previous read
 * began: records can change while they are being read, and the clocks may differ.
 */
export interface ChangedSinceQuery extends WarehouseQuery {
  readonly changedSince?: Date;
}

export interface DeliveryQuery extends ChangedSinceQuery {
  readonly direction: DeliveryDirection;
}

/** Where the data comes from, in terms that can be shown to users. */
export interface SapSource {
  readonly adapter: string;
  /** Host name and port, without credentials. */
  readonly host: string;
}

/**
 * Read-only access to SAP EWM, and the only way to reach it. Every failure is an `unavailable` error
 * with one of the `SAP_…` codes. Never more than two requests run at the same time; others wait.
 *
 * | Method                | Only changes | Remarks                                                |
 * | --------------------- | ------------ | ------------------------------------------------------ |
 * | `listWarehouses`      | no           |                                                        |
 * | `listStorageTypes`    | no           |                                                        |
 * | `listStorageBins`     | yes          | Misses bins of which only the stock changed            |
 * | `listWarehouseOrders` | yes          | Finds orders that were finished after their last change |
 * | `listWarehouseTasks`  | yes          | The same for tasks                                     |
 * | `listPhysicalStock`   | no           | SAP has no time of change, so read all of it           |
 * | `listDeliveryOrders`  | yes          | Finds a delivery of which only an item changed         |
 *
 * A list is not a snapshot: records can change between two pages. The primer is
 * `docs/sap/ewm-primer.md`.
 */
export abstract class SapEwmPort {
  abstract readonly source: SapSource;

  /**
   * Makes one small request. Rejects with the reason when SAP doesn't answer it soon.
   *
   * @returns how many milliseconds SAP took, without the wait for other requests.
   */
  abstract checkConnection(): Promise<number>;

  abstract listWarehouses(): Pages<Warehouse>;
  abstract listStorageTypes(query: WarehouseQuery): Pages<StorageType>;
  abstract listStorageBins(query: ChangedSinceQuery): Pages<StorageBin>;
  abstract listWarehouseOrders(query: ChangedSinceQuery): Pages<WarehouseOrder>;
  abstract listWarehouseTasks(query: ChangedSinceQuery): Pages<WarehouseTask>;
  abstract listPhysicalStock(query: WarehouseQuery): Pages<PhysicalStock>;
  abstract listDeliveryOrders(query: DeliveryQuery): Pages<DeliveryOrder>;
}
