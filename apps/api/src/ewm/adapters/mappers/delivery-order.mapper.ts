import { z } from 'zod';

import {
  combineProgress,
  type DeliveryOrder,
  type DeliveryOrderItem,
} from '../../domain/delivery-order';
import { toProgress } from './sap-codes';
import { dateOrNull, sapDateTime, textOrNull } from './sap-values';

/** SAP may send long lists in parts. We don't follow such a link, so it must not go unnoticed. */
const complete = z.never('has more items than were sent').optional();

/** Part of every header and item, in both directions. */
const common = {
  EWMWarehouse: z.string(),
  EWMDelivLastChangeUTCDateTime: sapDateTime,
};
const commonOfItems = {
  ...common,
  Product: z.string(),
  Batch: z.string(),
  ProductQuantity: z.number(),
  QuantityUnit: z.string(),
  CompletionStatus: z.string(),
};

/** `WhseInboundDeliveryItem` in the API "Warehouse Inbound Delivery". */
export const sapInboundItem = z.object({
  ...commonOfItems,
  EWMInboundDelivery: z.string(),
  EWMInboundDeliveryItem: z.string(),
  GoodsReceiptStatus: z.string(),
  PutawayStatus: z.string(),
});

/** `WhseInboundDeliveryHead`, without its items. */
export const sapInboundHead = z.object({
  ...common,
  EWMInboundDelivery: z.string(),
  EWMDeliveryDocumentType: z.string(),
  ShipFromParty: z.string(),
  ShipFromPartyName: z.string(),
  PlannedDeliveryUTCDateTime: sapDateTime.nullable(),
});

export const sapInboundDelivery = sapInboundHead.extend({
  _WhseInbDeliveryItem: z.array(sapInboundItem),
  '_WhseInbDeliveryItem@odata.nextLink': complete,
});

/** `WhseOutboundDeliveryOrderItem` in the API "Warehouse Outbound Delivery Order". */
export const sapOutboundItem = z.object({
  ...commonOfItems,
  EWMOutboundDeliveryOrder: z.string(),
  EWMOutboundDeliveryOrderItem: z.string(),
  PickingStatus: z.string(),
  GoodsIssueStatus: z.string(),
  PlndGoodsIssueStartUTCDateTime: sapDateTime.nullable(),
  ActlGoodsIssueStartUTCDateTime: sapDateTime.nullable(),
});

/** `WhseOutboundDeliveryOrderHead`, without its items. */
export const sapOutboundHead = z.object({
  ...common,
  EWMOutboundDeliveryOrder: z.string(),
  EWMDeliveryDocumentType: z.string(),
  ShipToParty: z.string(),
  ShipToPartyName: z.string(),
  PlannedDeliveryUTCDateTime: sapDateTime.nullable(),
});

export const sapOutboundDelivery = sapOutboundHead.extend({
  _WhseOutbDeliveryOrderItem: z.array(sapOutboundItem),
  '_WhseOutbDeliveryOrderItem@odata.nextLink': complete,
});

export function fromInboundDelivery(sap: z.infer<typeof sapInboundDelivery>): DeliveryOrder {
  const items = sap._WhseInbDeliveryItem;
  return {
    direction: 'inbound',
    deliveryNumber: sap.EWMInboundDelivery,
    partnerCode: textOrNull(sap.ShipFromParty),
    partnerName: textOrNull(sap.ShipFromPartyName),
    ...summarize(sap, items),
    plannedGoodsIssueAt: null,
    items: items.map((item) => ({
      ...toItem(item),
      itemNumber: item.EWMInboundDeliveryItem,
      handlingStatus: toProgress(item.PutawayStatus),
      postingStatus: toProgress(item.GoodsReceiptStatus),
      postedAt: null,
    })),
  };
}

export function fromOutboundDelivery(sap: z.infer<typeof sapOutboundDelivery>): DeliveryOrder {
  const items = sap._WhseOutbDeliveryOrderItem;
  return {
    direction: 'outbound',
    deliveryNumber: sap.EWMOutboundDeliveryOrder,
    partnerCode: textOrNull(sap.ShipToParty),
    partnerName: textOrNull(sap.ShipToPartyName),
    ...summarize(sap, items),
    plannedGoodsIssueAt: nextGoodsIssue(items),
    items: items.map((item) => ({
      ...toItem(item),
      itemNumber: item.EWMOutboundDeliveryOrderItem,
      handlingStatus: toProgress(item.PickingStatus),
      postingStatus: toProgress(item.GoodsIssueStatus),
      postedAt: dateOrNull(item.ActlGoodsIssueStartUTCDateTime),
    })),
  };
}

/**
 * SAP plans the goods issue of each item, and they can leave on different days. What counts is the earliest one that
 * is still to come, or of all items when everything has left.
 */
function nextGoodsIssue(items: readonly z.infer<typeof sapOutboundItem>[]): Date | null {
  const toLeave = items.filter(
    ({ GoodsIssueStatus }) => !['completed', 'notRelevant'].includes(toProgress(GoodsIssueStatus)),
  );
  const times = (toLeave.length > 0 ? toLeave : items)
    .map((item) => dateOrNull(item.PlndGoodsIssueStartUTCDateTime)?.getTime())
    .filter((time) => time !== undefined);
  return times.length > 0 ? new Date(Math.min(...times)) : null;
}

type Head = z.infer<typeof sapInboundHead> | z.infer<typeof sapOutboundHead>;
type Item = z.infer<typeof sapInboundItem> | z.infer<typeof sapOutboundItem>;

function summarize(
  head: Head,
  items: readonly Item[],
): Pick<
  DeliveryOrder,
  'warehouseCode' | 'documentTypeCode' | 'plannedAt' | 'completionStatus' | 'changedAt'
> {
  // The header alone would not do: it keeps its time when only an item changes.
  const changes = [head, ...items].map((part) => Date.parse(part.EWMDelivLastChangeUTCDateTime));
  return {
    warehouseCode: head.EWMWarehouse,
    documentTypeCode: head.EWMDeliveryDocumentType,
    plannedAt: dateOrNull(head.PlannedDeliveryUTCDateTime),
    completionStatus: combineProgress(items.map((item) => toProgress(item.CompletionStatus))),
    changedAt: new Date(Math.max(...changes)),
  };
}

function toItem(
  item: Item,
): Pick<DeliveryOrderItem, 'productCode' | 'batchCode' | 'quantity' | 'unit' | 'completionStatus'> {
  return {
    productCode: item.Product,
    batchCode: textOrNull(item.Batch),
    quantity: item.ProductQuantity,
    unit: item.QuantityUnit,
    completionStatus: toProgress(item.CompletionStatus),
  };
}
