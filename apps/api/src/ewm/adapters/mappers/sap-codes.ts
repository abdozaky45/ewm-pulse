import type { ProgressStatus } from '../../domain/delivery-order';
import type { WarehouseOrderStatus } from '../../domain/warehouse-order';
import type { WarehouseTaskStatus, WarehouseTaskType } from '../../domain/warehouse-task';

/*
 * SAP's codes and what they mean. `docs/sap/ewm-primer.md` has the source of each one. A code that is
 * not listed becomes `unknown`: a wrong guess would be worse, and a failure would stop all reading.
 */

const TASK_STATUSES = new Map<string, WarehouseTaskStatus>([
  ['', 'open'],
  ['C', 'confirmed'],
  // Assumed. SAP documents these two states, but not their codes.
  ['A', 'canceled'],
  ['B', 'waiting'],
]);

const ORDER_STATUSES = new Map<string, WarehouseOrderStatus>([
  ['', 'open'],
  ['D', 'inProcess'],
  ['C', 'confirmed'],
  // Assumed, as above.
  ['A', 'canceled'],
]);

/** SAP calls this the process category. */
const TASK_TYPES = new Map<string, WarehouseTaskType>([
  ['1', 'putaway'],
  ['2', 'picking'],
  ['3', 'internalMovement'],
  ['4', 'physicalInventory'],
  ['7', 'postingChange'],
]);

const PROGRESS = new Map<string, ProgressStatus>([
  ['0', 'notRelevant'],
  ['1', 'notStarted'],
  ['2', 'partial'],
  ['9', 'completed'],
]);

export const toTaskStatus = (code: string) => TASK_STATUSES.get(code) ?? 'unknown';
export const toOrderStatus = (code: string) => ORDER_STATUSES.get(code) ?? 'unknown';
export const toTaskType = (code: string) => TASK_TYPES.get(code) ?? 'unknown';
export const toProgress = (code: string) => PROGRESS.get(code) ?? 'unknown';
