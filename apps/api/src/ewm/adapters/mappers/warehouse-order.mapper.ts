import { z } from 'zod';

import type { WarehouseOrder } from '../../domain/warehouse-order';
import { toOrderStatus } from './sap-codes';
import { dateOrNull, sapDateTime, textOrNull } from './sap-values';

/** `WarehouseOrder` in the API "Warehouse Order and Warehouse Task". */
export const sapWarehouseOrder = z.object({
  EWMWarehouse: z.string(),
  WarehouseOrder: z.string(),
  WarehouseOrderStatus: z.string(),
  ActivityArea: z.string(),
  Queue: z.string(),
  ExecutingResource: z.string(),
  WhseOrderCreationDateTime: sapDateTime,
  WarehouseOrderStartDateTime: sapDateTime.nullable(),
  WhseOrderConfirmedDateTime: sapDateTime.nullable(),
  WhseOrderLatestStartDateTime: sapDateTime.nullable(),
  WhseOrderLastChgUTCDateTime: sapDateTime,
});

export function toWarehouseOrder(sap: z.infer<typeof sapWarehouseOrder>): WarehouseOrder {
  const status = toOrderStatus(sap.WarehouseOrderStatus);
  // SAP has one time for both.
  const finishedAt = dateOrNull(sap.WhseOrderConfirmedDateTime);
  return {
    warehouseCode: sap.EWMWarehouse,
    orderNumber: sap.WarehouseOrder,
    status,
    activityAreaCode: textOrNull(sap.ActivityArea),
    queueCode: textOrNull(sap.Queue),
    resourceCode: textOrNull(sap.ExecutingResource),
    createdAt: new Date(sap.WhseOrderCreationDateTime),
    startedAt: dateOrNull(sap.WarehouseOrderStartDateTime),
    confirmedAt: status === 'canceled' ? null : finishedAt,
    canceledAt: status === 'canceled' ? finishedAt : null,
    latestStartAt: dateOrNull(sap.WhseOrderLatestStartDateTime),
    changedAt: new Date(sap.WhseOrderLastChgUTCDateTime),
  };
}
