import type { z } from 'zod';

import type { DeliveryOrder } from '../domain/delivery-order';
import type { PhysicalStock } from '../domain/physical-stock';
import type { StorageBin } from '../domain/storage-bin';
import type { StorageType } from '../domain/storage-type';
import type { Warehouse } from '../domain/warehouse';
import type { WarehouseOrder } from '../domain/warehouse-order';
import type { WarehouseTask } from '../domain/warehouse-task';
import {
  type ChangedSinceQuery,
  type DeliveryQuery,
  type Pages,
  SapEwmPort,
  type SapSource,
  type WarehouseQuery,
} from '../ports/sap-ewm.port';
import { readChangedWork } from './changed-work.reader';
import { readDeliveryOrders } from './delivery-order.reader';
import { sapPhysicalStock, toPhysicalStock } from './mappers/physical-stock.mapper';
import { sapStorageBin, toStorageBin } from './mappers/storage-bin.mapper';
import { sapStorageType, toStorageType } from './mappers/storage-type.mapper';
import { sapWarehouse, toWarehouse } from './mappers/warehouse.mapper';
import { sapWarehouseOrder, toWarehouseOrder } from './mappers/warehouse-order.mapper';
import { sapWarehouseTask, toWarehouseTask } from './mappers/warehouse-task.mapper';
import { ODataClient, type ODataClientOptions } from './odata/odata-client';
import { and, eq, type Filter, type ODataQuery, since } from './odata/odata-query';
import { authHeaders, type SapAuth } from './odata/sap-auth';
import { SAP_RESOURCES } from './sap-resources';

/** Short, because somebody is waiting for the answer. */
const CHECK_TIMEOUT_MS = 3_000;

export interface ODataEwmAdapterOptions extends Omit<ODataClientOptions, 'headers'> {
  /** The name to show for this system, such as `mock`. */
  readonly name: string;
  readonly auth: SapAuth;
}

/**
 * Reads SAP EWM through its OData V4 APIs. The same code serves the local mock, SAP's sandbox and a real
 * system: only the address and the way to sign in differ.
 */
export class ODataEwmAdapter extends SapEwmPort {
  readonly source: SapSource;
  private readonly client: ODataClient;

  constructor({ name, auth, ...options }: ODataEwmAdapterOptions) {
    super();
    this.source = { adapter: name, host: new URL(options.baseUrl).host };
    this.client = new ODataClient({ ...options, headers: authHeaders(auth) });
  }

  checkConnection(): Promise<number> {
    const query = { select: ['EWMWarehouse'], top: 1 };
    return this.client.check(SAP_RESOURCES.warehouses, query, CHECK_TIMEOUT_MS);
  }

  listWarehouses(): Pages<Warehouse> {
    return this.read(SAP_RESOURCES.warehouses, sapWarehouse, toWarehouse, {
      orderBy: ['EWMWarehouse'],
    });
  }

  listStorageTypes({ warehouseCode }: WarehouseQuery): Pages<StorageType> {
    return this.read(SAP_RESOURCES.storageTypes, sapStorageType, toStorageType, {
      filter: eq('EWMWarehouse', warehouseCode),
      orderBy: ['EWMWarehouse', 'EWMStorageType'],
    });
  }

  listStorageBins({ warehouseCode, changedSince }: ChangedSinceQuery): Pages<StorageBin> {
    const isChanged = changedSince && since('EWMStorageBinLastChgDateTime', changedSince);
    return this.read(SAP_RESOURCES.storageBins, sapStorageBin, toStorageBin, {
      filter: and(eq('EWMWarehouse', warehouseCode), isChanged),
      orderBy: ['EWMWarehouse', 'EWMStorageBin'],
    });
  }

  listWarehouseOrders(query: ChangedSinceQuery): Pages<WarehouseOrder> {
    const read = (filter: Filter) =>
      this.read(SAP_RESOURCES.warehouseOrders, sapWarehouseOrder, toWarehouseOrder, {
        filter,
        orderBy: ['EWMWarehouse', 'WarehouseOrder'],
      });
    return readChangedWork(read, query, {
      changedAt: 'WhseOrderLastChgUTCDateTime',
      finishedAt: 'WhseOrderConfirmedDateTime',
      numberOf: ({ orderNumber }) => orderNumber,
    });
  }

  listWarehouseTasks(query: ChangedSinceQuery): Pages<WarehouseTask> {
    const read = (filter: Filter) =>
      this.read(SAP_RESOURCES.warehouseTasks, sapWarehouseTask, toWarehouseTask, {
        filter,
        orderBy: ['EWMWarehouse', 'WarehouseTask', 'WarehouseTaskItem'],
      });
    return readChangedWork(read, query, {
      changedAt: 'WhseTaskLastChgUTCDateTime',
      finishedAt: 'WhseTaskConfUTCDateTime',
      numberOf: ({ taskNumber }) => taskNumber,
    });
  }

  listPhysicalStock({ warehouseCode }: WarehouseQuery): Pages<PhysicalStock> {
    return this.read(SAP_RESOURCES.physicalStock, sapPhysicalStock, toPhysicalStock, {
      filter: eq('EWMWarehouse', warehouseCode),
      orderBy: ['ParentHandlingUnitUUID', 'StockItemUUID'],
    });
  }

  listDeliveryOrders(query: DeliveryQuery): Pages<DeliveryOrder> {
    return readDeliveryOrders(this.client, query);
  }

  /** Asks for exactly the fields in the schema, checks them, and maps them to our own type. */
  private read<Shape extends z.ZodRawShape, T>(
    resource: string,
    schema: z.ZodObject<Shape>,
    toDomain: (record: z.output<z.ZodObject<Shape>>) => T,
    query: Pick<ODataQuery, 'filter'> & Required<Pick<ODataQuery, 'orderBy'>>,
  ): Pages<T> {
    const select = Object.keys(schema.shape);
    return this.client.pages(resource, { ...query, select }, schema.transform(toDomain));
  }
}
