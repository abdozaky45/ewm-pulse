export const WAREHOUSE_TASK_STATUSES = [
  'open',
  'waiting',
  'confirmed',
  'canceled',
  'unknown',
] as const;
export type WarehouseTaskStatus = (typeof WAREHOUSE_TASK_STATUSES)[number];

export const WAREHOUSE_TASK_TYPES = [
  'putaway',
  'picking',
  'internalMovement',
  'physicalInventory',
  'postingChange',
  'unknown',
] as const;
export type WarehouseTaskType = (typeof WAREHOUSE_TASK_TYPES)[number];

/** One end of a movement. The codes are `null` for a movement from or to a resource. */
export interface TaskLocation {
  readonly storageTypeCode: string | null;
  readonly binCode: string | null;
}

/** One movement of goods. `warehouseCode` and `taskNumber` identify it for its whole life. */
export interface WarehouseTask {
  readonly warehouseCode: string;
  readonly taskNumber: string;
  readonly orderNumber: string | null;
  readonly type: WarehouseTaskType;
  readonly status: WarehouseTaskStatus;
  /** `null` when a whole handling unit moves. */
  readonly productCode: string | null;
  readonly batchCode: string | null;
  readonly unit: string | null;
  readonly plannedQuantity: number;
  readonly actualQuantity: number;
  /** What was planned but not found. */
  readonly differenceQuantity: number;
  readonly source: TaskLocation;
  readonly destination: TaskLocation;
  readonly activityAreaCode: string | null;
  readonly queueCode: string | null;
  readonly resourceCode: string | null;
  readonly deliveryNumber: string | null;
  readonly deliveryItemNumber: string | null;
  readonly createdAt: Date;
  readonly confirmedAt: Date | null;
  readonly canceledAt: Date | null;
  /** Can be earlier than the confirmation or the cancellation. */
  readonly changedAt: Date;
}
