import type { EntitySet, Row, Service } from '../odata/entity.ts';
import type { Snapshot } from '../simulation/simulation.ts';
import type { Inbound, Outbound } from '../simulation/work.ts';
import {
  COMPLETED,
  dateTime,
  dateTimeIfPast,
  latestPast,
  NO_TEXT,
  NOT_STARTED,
  PARTIALLY_COMPLETED,
} from './values.ts';

type SnapshotsAt = (now: Date) => readonly Snapshot[];

/*
 * In both services, the time of change on a header stays at its creation: in SAP's examples it does not
 * move when only an item changes. Whoever looks for changed deliveries must look at the items, too.
 */

export function inboundDeliveryService(snapshotsAt: SnapshotsAt): Service {
  const items: EntitySet = {
    name: 'WhseInboundDeliveryItem',
    key: ['EWMInboundDelivery', 'EWMInboundDeliveryItem'],
    isEditable: true,
    fields: {
      EWMInboundDelivery: 'string',
      EWMInboundDeliveryItem: 'string',
      EWMWarehouse: 'string',
      Product: 'string',
      Batch: 'string',
      ProductQuantity: 'number',
      QuantityUnit: 'string',
      GoodsReceiptStatus: 'string',
      PutawayStatus: 'string',
      CompletionStatus: 'string',
      EWMDelivLastChangeUTCDateTime: 'dateTime',
    },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, inbound, now }) =>
        inbound.flatMap((delivery) => toInboundItems(warehouse.code, delivery, now)),
      ),
  };
  const heads: EntitySet = {
    name: 'WhseInboundDeliveryHead',
    key: ['EWMInboundDelivery'],
    isEditable: true,
    fields: {
      EWMInboundDelivery: 'string',
      EWMWarehouse: 'string',
      EWMDeliveryDocumentCategory: 'string',
      EWMDeliveryDocumentType: 'string',
      ShipFromParty: 'string',
      ShipFromPartyName: 'string',
      PlannedDeliveryUTCDateTime: 'dateTime',
      EWMDelivLastChangeUTCDateTime: 'dateTime',
    },
    expandable: { _WhseInbDeliveryItem: { target: items, on: ['EWMInboundDelivery'] } },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, inbound }) =>
        inbound.map((delivery) => ({
          EWMInboundDelivery: delivery.number,
          EWMWarehouse: warehouse.code,
          EWMDeliveryDocumentCategory: 'PDI',
          EWMDeliveryDocumentType: 'INB',
          ShipFromParty: delivery.partner,
          ShipFromPartyName: nameOf(delivery.partner),
          PlannedDeliveryUTCDateTime: dateTime(delivery.plannedAt),
          EWMDelivLastChangeUTCDateTime: dateTime(delivery.announcedAt),
        })),
      ),
  };
  return {
    path: 'api_whse_inb_delivery_2/srvd_a2x/sap/warehouseinbounddelivery/0001',
    entitySets: [heads, items],
  };
}

export function outboundDeliveryService(snapshotsAt: SnapshotsAt): Service {
  const items: EntitySet = {
    name: 'WhseOutboundDeliveryOrderItem',
    key: ['EWMOutboundDeliveryOrder', 'EWMOutboundDeliveryOrderItem'],
    isEditable: true,
    fields: {
      EWMOutboundDeliveryOrder: 'string',
      EWMOutboundDeliveryOrderItem: 'string',
      EWMWarehouse: 'string',
      Product: 'string',
      Batch: 'string',
      ProductQuantity: 'number',
      QuantityUnit: 'string',
      PickingStatus: 'string',
      GoodsIssueStatus: 'string',
      CompletionStatus: 'string',
      PlndGoodsIssueStartUTCDateTime: 'dateTime',
      ActlGoodsIssueStartUTCDateTime: 'dateTime',
      EWMDelivLastChangeUTCDateTime: 'dateTime',
    },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, outbound, now }) =>
        outbound.flatMap((delivery) => toOutboundItems(warehouse.code, delivery, now)),
      ),
  };
  const heads: EntitySet = {
    name: 'WhseOutboundDeliveryOrderHead',
    key: ['EWMOutboundDeliveryOrder'],
    isEditable: true,
    fields: {
      EWMOutboundDeliveryOrder: 'string',
      EWMWarehouse: 'string',
      EWMDeliveryDocumentCategory: 'string',
      EWMDeliveryDocumentType: 'string',
      ShipToParty: 'string',
      ShipToPartyName: 'string',
      PlannedDeliveryUTCDateTime: 'dateTime',
      PlannedOutOfYardUTCDateTime: 'dateTime',
      EWMDelivLastChangeUTCDateTime: 'dateTime',
    },
    expandable: { _WhseOutbDeliveryOrderItem: { target: items, on: ['EWMOutboundDeliveryOrder'] } },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, outbound }) =>
        outbound.map((delivery) => ({
          EWMOutboundDeliveryOrder: delivery.number,
          EWMWarehouse: warehouse.code,
          EWMDeliveryDocumentCategory: 'PDO',
          EWMDeliveryDocumentType: 'OUT',
          ShipToParty: delivery.partner,
          ShipToPartyName: nameOf(delivery.partner),
          PlannedDeliveryUTCDateTime: dateTime(delivery.arrivalAt),
          PlannedOutOfYardUTCDateTime: dateTime(delivery.departureAt),
          EWMDelivLastChangeUTCDateTime: dateTime(delivery.createdAt),
        })),
      ),
  };
  return {
    path: 'api_warehouse_odo_2/srvd_a2x/sap/warehouseoutbdeliveryorder/0001',
    entitySets: [heads, items],
  };
}

function toInboundItems(warehouse: string, delivery: Inbound, now: number): Row[] {
  const { number, announcedAt, receivedAt } = delivery;

  return delivery.items.map(({ number: item, product, quantity, pallets }) => {
    const putaways = pallets.map(({ putaway }) => putaway.finishedAt);
    const done = putaways.filter((time) => time <= now).length;
    const putawayStatus =
      done === 0 ? NOT_STARTED : done < putaways.length ? PARTIALLY_COMPLETED : COMPLETED;
    return {
      EWMInboundDelivery: number,
      EWMInboundDeliveryItem: item,
      EWMWarehouse: warehouse,
      Product: product.code,
      Batch: NO_TEXT,
      ProductQuantity: quantity,
      QuantityUnit: 'PC',
      GoodsReceiptStatus: receivedAt <= now ? COMPLETED : NOT_STARTED,
      PutawayStatus: putawayStatus,
      CompletionStatus: putawayStatus === COMPLETED ? COMPLETED : NOT_STARTED,
      EWMDelivLastChangeUTCDateTime: latestPast([announcedAt, receivedAt, ...putaways], now),
    };
  });
}

function toOutboundItems(warehouse: string, delivery: Outbound, now: number): Row[] {
  const { number, createdAt, plannedIssueAt, issuedAt } = delivery;
  const leftStatus = issuedAt <= now ? COMPLETED : NOT_STARTED;

  return delivery.items.map(({ number: item, pick: { task } }) => ({
    EWMOutboundDeliveryOrder: number,
    EWMOutboundDeliveryOrderItem: item,
    EWMWarehouse: warehouse,
    Product: task.product.code,
    Batch: NO_TEXT,
    ProductQuantity: task.quantity,
    QuantityUnit: 'PC',
    PickingStatus: task.finishedAt <= now ? COMPLETED : NOT_STARTED,
    GoodsIssueStatus: leftStatus,
    CompletionStatus: leftStatus,
    PlndGoodsIssueStartUTCDateTime: dateTime(plannedIssueAt),
    ActlGoodsIssueStartUTCDateTime: dateTimeIfPast(issuedAt, now),
    EWMDelivLastChangeUTCDateTime: latestPast([createdAt, task.finishedAt, issuedAt], now),
  }));
}

/** `CUST-07` becomes `Customer 07`. */
function nameOf(partner: string): string {
  const [kind = '', number = ''] = partner.split('-');
  return `${kind.charAt(0)}${kind.slice(1).toLowerCase()} ${number}`;
}
