import type { AgeLimits } from '../domain/age-groups';
import type { Bucket } from '../domain/buckets';
import type { TaskCount } from '../domain/tasks-by-type';
import type { Period } from '../domain/time-range';

export interface FinishedTasks {
  readonly confirmed: number;
  readonly canceled: number;
}

export interface OpenOrders {
  readonly open: number;
  readonly inProcess: number;
  /** With a status that we don't know. It is neither confirmed nor canceled. */
  readonly unknown: number;
}

export interface TasksInBucket extends TaskCount {
  /** The position in the list that was asked for. */
  readonly bucket: number;
}

export interface TasksOfAge extends TaskCount {
  /** The position in the list of age groups. */
  readonly group: number;
  readonly oldestCreatedAt: Date;
}

export interface CycleTimes extends TaskCount {
  /** The position in the list that was asked for, or `null` for all of them together. */
  readonly bucket: number | null;
  readonly medianSeconds: number;
  readonly p90Seconds: number;
}

/** What the tasks and orders of some warehouses add up to. */
export abstract class TaskFigures {
  abstract countOpenTasks(warehouseCodes: readonly string[]): Promise<TaskCount[]>;
  abstract countOpenOrders(warehouseCodes: readonly string[]): Promise<OpenOrders>;
  abstract countFinishedTasks(
    warehouseCodes: readonly string[],
    period: Period,
  ): Promise<FinishedTasks>;
  /** @param buckets without a gap, in order. One without a task is not in the answer. */
  abstract countConfirmedTasks(
    warehouseCodes: readonly string[],
    buckets: readonly Bucket[],
  ): Promise<TasksInBucket[]>;
  /** @param limits in hours. */
  abstract countOpenTasksByAge(
    warehouseCodes: readonly string[],
    now: Date,
    limits: AgeLimits,
  ): Promise<TasksOfAge[]>;
  /** @param buckets without a gap, in order. One without a task is not in the answer. */
  abstract measureCycleTimes(
    warehouseCodes: readonly string[],
    buckets: readonly Bucket[],
  ): Promise<CycleTimes[]>;
}
