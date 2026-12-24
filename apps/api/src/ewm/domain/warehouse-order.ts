export const WAREHOUSE_ORDER_STATUSES = [
  'open',
  'inProcess',
  'confirmed',
  'canceled',
  'unknown',
] as const;
export type WarehouseOrderStatus = (typeof WAREHOUSE_ORDER_STATUSES)[number];

/** Tasks that one worker does in one go. */
export interface WarehouseOrder {
  readonly warehouseCode: string;
  readonly orderNumber: string;
  readonly status: WarehouseOrderStatus;
  readonly activityAreaCode: string | null;
  readonly queueCode: string | null;
  /** The person, forklift or robot doing the work. */
  readonly resourceCode: string | null;
  readonly createdAt: Date;
  readonly startedAt: Date | null;
  readonly confirmedAt: Date | null;
  /** Not every canceled order has one. */
  readonly canceledAt: Date | null;
  /** Starting later than this puts the delivery at risk. */
  readonly latestStartAt: Date | null;
  /** Can be earlier than the confirmation or the cancellation. */
  readonly changedAt: Date;
}
