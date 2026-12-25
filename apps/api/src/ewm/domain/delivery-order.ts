export type DeliveryDirection = 'inbound' | 'outbound';

export const PROGRESS_STATUSES = [
  'notRelevant',
  'notStarted',
  'partial',
  'completed',
  'unknown',
] as const;
export type ProgressStatus = (typeof PROGRESS_STATUSES)[number];

export interface DeliveryOrderItem {
  readonly itemNumber: string;
  readonly productCode: string;
  readonly batchCode: string | null;
  readonly quantity: number;
  readonly unit: string;
  /** The work in the warehouse: putaway of an inbound delivery, picking of an outbound one. */
  readonly handlingStatus: ProgressStatus;
  /** Whether the goods officially entered or left: goods receipt or goods issue. */
  readonly postingStatus: ProgressStatus;
  readonly completionStatus: ProgressStatus;
  /** When the goods issue was posted. SAP does not report this for a goods receipt. */
  readonly postedAt: Date | null;
}

export interface DeliveryOrder {
  readonly direction: DeliveryDirection;
  readonly warehouseCode: string;
  readonly deliveryNumber: string;
  readonly documentTypeCode: string;
  /** The supplier of an inbound delivery, the customer of an outbound one. */
  readonly partnerCode: string | null;
  readonly partnerName: string | null;
  /** When the goods should arrive, here or at the customer. */
  readonly plannedAt: Date | null;
  /** When the goods should leave the warehouse. SAP has it only for outbound deliveries. */
  readonly plannedGoodsIssueAt: Date | null;
  /** Combined from the items. */
  readonly completionStatus: ProgressStatus;
  /** The latest change of the header or of any item. */
  readonly changedAt: Date;
  readonly items: readonly DeliveryOrderItem[];
}

/** Sums up the items of a delivery. An item that is not relevant has no say. */
export function combineProgress(statuses: readonly ProgressStatus[]): ProgressStatus {
  const relevant = new Set(statuses.filter((status) => status !== 'notRelevant'));

  if (relevant.has('unknown')) {
    return 'unknown';
  }
  const [first] = relevant;
  return relevant.size > 1 ? 'partial' : (first ?? 'notRelevant');
}
