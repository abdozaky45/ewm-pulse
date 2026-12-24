import type { EntitySet, Row, Service } from '../odata/entity.ts';
import type { Snapshot } from '../simulation/simulation.ts';
import type { Order, Task, TaskKind } from '../simulation/work.ts';
import {
  CONFIRMED,
  dateTime,
  dateTimeIfPast,
  latestPast,
  NO_NUMBER,
  NO_TEXT,
  OPEN,
  ORDER_IN_PROCESS,
} from './values.ts';

interface Kind {
  readonly category: string;
  readonly processType: string;
  readonly referenceDocument: string;
}

const KINDS: Readonly<Record<TaskKind, Kind>> = {
  putaway: { category: '1', processType: 'PUT1', referenceDocument: 'PDI' },
  picking: { category: '2', processType: 'PIC1', referenceDocument: 'PDO' },
  internal: { category: '3', processType: 'INT1', referenceDocument: 'SPC' },
};

export function orderAndTaskService(snapshotsAt: (now: Date) => readonly Snapshot[]): Service {
  const orders: EntitySet = {
    name: 'WarehouseOrder',
    key: ['EWMWarehouse', 'WarehouseOrder'],
    isEditable: true,
    fields: {
      EWMWarehouse: 'string',
      WarehouseOrder: 'string',
      WarehouseOrderStatus: 'string',
      WhseOrderCreationDateTime: 'dateTime',
      WarehouseOrderStartDateTime: 'dateTime',
      WhseOrderConfirmedDateTime: 'dateTime',
      WhseOrderLastChgUTCDateTime: 'dateTime',
      WhseOrderLatestStartDateTime: 'dateTime',
      ActivityArea: 'string',
      Queue: 'string',
      ExecutingResource: 'string',
    },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, orders, now }) =>
        orders.map((order) => toOrder(warehouse.code, order, now)),
      ),
  };
  const tasks: EntitySet = {
    name: 'WarehouseTask',
    key: ['EWMWarehouse', 'WarehouseTask', 'WarehouseTaskItem'],
    isEditable: true,
    fields: {
      EWMWarehouse: 'string',
      WarehouseTask: 'string',
      WarehouseTaskItem: 'string',
      WarehouseOrder: 'string',
      WhseTaskCrtnUTCDateTime: 'dateTime',
      WhseTaskLastChgUTCDateTime: 'dateTime',
      WhseTaskConfUTCDateTime: 'dateTime',
      WarehouseTaskStatus: 'string',
      WarehouseProcessType: 'string',
      WarehouseProcessCategory: 'string',
      Product: 'string',
      Batch: 'string',
      BaseUnit: 'string',
      TargetQuantityInBaseUnit: 'number',
      ActualQuantityInBaseUnit: 'number',
      DifferenceQuantityInBaseUnit: 'number',
      SourceStorageType: 'string',
      SourceStorageBin: 'string',
      SourceHandlingUnit: 'string',
      DestinationStorageType: 'string',
      DestinationStorageBin: 'string',
      ActivityArea: 'string',
      WarehouseOrderQueue: 'string',
      ExecutingResource: 'string',
      EWMReferenceDocumentCategory: 'string',
      EWMDelivery: 'string',
      EWMDeliveryItem: 'string',
    },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, orders, now }) =>
        orders.flatMap((order) =>
          order.tasks.map((task) => toTask(warehouse.code, order, task, now)),
        ),
      ),
  };
  return {
    path: 'api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder/0001',
    entitySets: [orders, tasks],
  };
}

function toOrder(warehouse: string, order: Order, now: number): Row {
  const { createdAt, startedAt, confirmedAt, latestStartAt } = order;
  return {
    EWMWarehouse: warehouse,
    WarehouseOrder: order.number,
    WarehouseOrderStatus:
      confirmedAt <= now ? CONFIRMED : startedAt <= now ? ORDER_IN_PROCESS : OPEN,
    WhseOrderCreationDateTime: dateTime(createdAt),
    WarehouseOrderStartDateTime: dateTimeIfPast(startedAt, now),
    WhseOrderConfirmedDateTime: dateTimeIfPast(confirmedAt, now),
    WhseOrderLastChgUTCDateTime: latestPast([createdAt, startedAt, confirmedAt], now),
    WhseOrderLatestStartDateTime: latestStartAt === undefined ? null : dateTime(latestStartAt),
    ActivityArea: order.area,
    Queue: order.queue,
    ExecutingResource: startedAt <= now ? order.resource : NO_TEXT,
  };
}

function toTask(warehouse: string, order: Order, task: Task, now: number): Row {
  const isConfirmed = task.confirmedAt <= now;
  const kind = KINDS[task.kind];
  return {
    EWMWarehouse: warehouse,
    WarehouseTask: task.number,
    // Part of the key, and yet it changes, as in SAP.
    WarehouseTaskItem: isConfirmed ? '1' : '0',
    WarehouseOrder: order.number,
    WhseTaskCrtnUTCDateTime: dateTime(order.createdAt),
    WhseTaskLastChgUTCDateTime: latestPast([order.createdAt, task.confirmedAt], now),
    WhseTaskConfUTCDateTime: dateTimeIfPast(task.confirmedAt, now),
    WarehouseTaskStatus: isConfirmed ? CONFIRMED : OPEN,
    WarehouseProcessType: kind.processType,
    WarehouseProcessCategory: kind.category,
    Product: task.product.code,
    Batch: NO_TEXT,
    BaseUnit: 'PC',
    TargetQuantityInBaseUnit: task.quantity,
    ActualQuantityInBaseUnit: isConfirmed ? task.quantity - task.missing : 0,
    DifferenceQuantityInBaseUnit: isConfirmed ? task.missing : 0,
    SourceStorageType: task.from.storageType,
    SourceStorageBin: task.from.bin,
    SourceHandlingUnit: task.handlingUnit,
    DestinationStorageType: task.to.storageType,
    DestinationStorageBin: task.to.bin,
    ActivityArea: order.area,
    WarehouseOrderQueue: order.queue,
    ExecutingResource: isConfirmed ? order.resource : NO_TEXT,
    EWMReferenceDocumentCategory: kind.referenceDocument,
    EWMDelivery: task.delivery?.number ?? NO_TEXT,
    EWMDeliveryItem: task.delivery?.item ?? NO_NUMBER,
  };
}
