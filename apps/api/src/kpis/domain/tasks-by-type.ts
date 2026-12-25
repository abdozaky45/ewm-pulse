import { WAREHOUSE_TASK_TYPES, type WarehouseTaskType } from '../../ewm';

export type TasksByType = Readonly<Record<WarehouseTaskType, number>>;

export interface TaskCount {
  readonly type: WarehouseTaskType;
  readonly count: number;
}

export interface TaskTotals {
  readonly total: number;
  readonly byType: TasksByType;
}

/** Adds the counts up. Every type is there, also with 0, so that nobody has to look whether it is. */
export function totalsOf(counts: readonly TaskCount[]): TaskTotals {
  const byType = Object.fromEntries(WAREHOUSE_TASK_TYPES.map((type) => [type, 0])) as Record<
    WarehouseTaskType,
    number
  >;
  let total = 0;
  for (const { type, count } of counts) {
    byType[type] += count;
    total += count;
  }
  return { total, byType };
}
