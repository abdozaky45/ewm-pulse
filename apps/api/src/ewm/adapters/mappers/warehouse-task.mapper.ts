import { z } from 'zod';

import type { WarehouseTask } from '../../domain/warehouse-task';
import { toTaskStatus, toTaskType } from './sap-codes';
import { dateOrNull, numberOrNull, sapDateTime, textOrNull } from './sap-values';

/**
 * `WarehouseTask` in the API "Warehouse Order and Warehouse Task". The third part of its key,
 * `WarehouseTaskItem`, is not here on purpose: it changes when the task is confirmed.
 */
export const sapWarehouseTask = z.object({
  EWMWarehouse: z.string(),
  WarehouseTask: z.string(),
  WarehouseOrder: z.string(),
  WarehouseProcessCategory: z.string(),
  WarehouseTaskStatus: z.string(),
  Product: z.string(),
  Batch: z.string(),
  BaseUnit: z.string(),
  TargetQuantityInBaseUnit: z.number(),
  ActualQuantityInBaseUnit: z.number(),
  DifferenceQuantityInBaseUnit: z.number(),
  SourceStorageType: z.string(),
  SourceStorageBin: z.string(),
  DestinationStorageType: z.string(),
  DestinationStorageBin: z.string(),
  ActivityArea: z.string(),
  WarehouseOrderQueue: z.string(),
  ExecutingResource: z.string(),
  EWMDelivery: z.string(),
  EWMDeliveryItem: z.string(),
  WhseTaskCrtnUTCDateTime: sapDateTime,
  WhseTaskConfUTCDateTime: sapDateTime.nullable(),
  WhseTaskLastChgUTCDateTime: sapDateTime,
});

export function toWarehouseTask(sap: z.infer<typeof sapWarehouseTask>): WarehouseTask {
  const status = toTaskStatus(sap.WarehouseTaskStatus);
  // SAP has one time for both.
  const finishedAt = dateOrNull(sap.WhseTaskConfUTCDateTime);
  return {
    warehouseCode: sap.EWMWarehouse,
    taskNumber: sap.WarehouseTask,
    orderNumber: numberOrNull(sap.WarehouseOrder),
    type: toTaskType(sap.WarehouseProcessCategory),
    status,
    productCode: textOrNull(sap.Product),
    batchCode: textOrNull(sap.Batch),
    unit: textOrNull(sap.BaseUnit),
    plannedQuantity: sap.TargetQuantityInBaseUnit,
    actualQuantity: sap.ActualQuantityInBaseUnit,
    differenceQuantity: sap.DifferenceQuantityInBaseUnit,
    source: {
      storageTypeCode: textOrNull(sap.SourceStorageType),
      binCode: textOrNull(sap.SourceStorageBin),
    },
    destination: {
      storageTypeCode: textOrNull(sap.DestinationStorageType),
      binCode: textOrNull(sap.DestinationStorageBin),
    },
    activityAreaCode: textOrNull(sap.ActivityArea),
    queueCode: textOrNull(sap.WarehouseOrderQueue),
    resourceCode: textOrNull(sap.ExecutingResource),
    deliveryNumber: numberOrNull(sap.EWMDelivery),
    deliveryItemNumber: numberOrNull(sap.EWMDeliveryItem),
    createdAt: new Date(sap.WhseTaskCrtnUTCDateTime),
    confirmedAt: status === 'canceled' ? null : finishedAt,
    canceledAt: status === 'canceled' ? finishedAt : null,
    changedAt: new Date(sap.WhseTaskLastChgUTCDateTime),
  };
}
