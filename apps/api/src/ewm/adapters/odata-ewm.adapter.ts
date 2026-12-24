import type { z } from 'zod';

import type { DeliveryOrder } from '../domain/delivery-order';
import type { PhysicalStock } from '../domain/physical-stock';
import type { StorageBin } from '../domain/storage-bin';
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
import { readDeliveryOrders } from './delivery-order.reader';
import { sapPhysicalStock, toPhysicalStock } from './mappers/physical-stock.mapper';
import { sapStorageBin, toStorageBin } from './mappers/storage-bin.mapper';
import { sapWarehouse, toWarehouse } from './mappers/warehouse.mapper';
import { sapWarehouseOrder, toWarehouseOrder } from './mappers/warehouse-order.mapper';
import { sapWarehouseTask, toWarehouseTask } from './mappers/warehouse-task.mapper';
import { ODataClient, type ODataClientOptions } from './odata/odata-client';
import { and, eq, type ODataQuery, since } from './odata/odata-query';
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

  async checkConnection(): Promise<void> {
    const query = { select: ['EWMWarehouse'], top: 1 };
    await this.client.check(SAP_RESOURCES.warehouses, query, CHECK_TIMEOUT_MS);
  }

  listWarehouses(): Pages<Warehouse> {
    return this.read(SAP_RESOURCES.warehouses, sapWarehouse, toWarehouse, {
      orderBy: ['EWMWarehouse'],
    });
  }

  listStorageBins(query: ChangedSinceQuery): Pages<StorageBin> {
    return this.read(SAP_RESOURCES.storageBins, sapStorageBin, toStorageBin, {
      filter: matching(query, 'EWMStorageBinLastChgDateTime'),
      orderBy: ['EWMWarehouse', 'EWMStorageBin'],
    });
  }

  listWarehouseOrders(query: ChangedSinceQuery): Pages<WarehouseOrder> {
    return this.read(SAP_RESOURCES.warehouseOrders, sapWarehouseOrder, toWarehouseOrder, {
      filter: matching(query, 'WhseOrderLastChgUTCDateTime'),
      orderBy: ['EWMWarehouse', 'WarehouseOrder'],
    });
  }

  listWarehouseTasks(query: ChangedSinceQuery): Pages<WarehouseTask> {
    return this.read(SAP_RESOURCES.warehouseTasks, sapWarehouseTask, toWarehouseTask, {
      filter: matching(query, 'WhseTaskLastChgUTCDateTime'),
      orderBy: ['EWMWarehouse', 'WarehouseTask', 'WarehouseTaskItem'],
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

function matching({ warehouseCode, changedSince }: ChangedSinceQuery, changedAt: string) {
  return and(eq('EWMWarehouse', warehouseCode), changedSince && since(changedAt, changedSince));
}
