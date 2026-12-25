import { Injectable } from '@nestjs/common';

import { WAREHOUSE_TASK_STATUSES, WAREHOUSE_TASK_TYPES, type WarehouseTaskType } from '../../ewm';
import { DatabaseContext } from '../../shared/database/database-context';
import type { AgeLimits } from '../domain/age-groups';
import type { Bucket } from '../domain/buckets';
import type { TaskCount } from '../domain/tasks-by-type';
import type { Period } from '../domain/time-range';
import {
  type CycleTimes,
  type FinishedTasks,
  type OpenOrders,
  TaskFigures,
  type TasksInBucket,
  type TasksOfAge,
} from '../ports/task-figures.port';
import { labelOf, valuesByLabel } from './enum-labels';

const SECONDS_PER_HOUR = 3600;

/** Whatever is not finished, also when we don't know the code. */
const OPEN = WAREHOUSE_TASK_STATUSES.filter((it) => it !== 'confirmed' && it !== 'canceled');
const OPEN_LABELS = OPEN.map(labelOf);
const TYPES = valuesByLabel(WAREHOUSE_TASK_TYPES);

/** A row as PostgreSQL returns it. */
type Raw<T extends { type: WarehouseTaskType }> = Omit<T, 'type'> & { readonly type: string };

/**
 * PostgreSQL adds everything up. The times at which a bucket or a group begins come from us, so that it doesn't
 * have to know about time zones.
 *
 * `deleted_at` only counts for open tasks. A finished one stays part of the past when SAP has it no more.
 */
@Injectable()
export class PrismaTaskFigures extends TaskFigures {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  async countOpenTasks(warehouseCodes: readonly string[]): Promise<TaskCount[]> {
    const rows = await this.database.client.warehouseTask.groupBy({
      by: ['type'],
      where: { warehouseCode: { in: [...warehouseCodes] }, status: { in: OPEN }, deletedAt: null },
      _count: true,
    });
    return rows.map(({ type, _count: count }) => ({ type, count }));
  }

  async countOpenOrders(warehouseCodes: readonly string[]): Promise<OpenOrders> {
    const rows = await this.database.client.warehouseOrder.groupBy({
      by: ['status'],
      where: {
        warehouseCode: { in: [...warehouseCodes] },
        status: { in: ['open', 'inProcess', 'unknown'] },
        deletedAt: null,
      },
      _count: true,
    });
    const countOf = (wanted: keyof OpenOrders) =>
      rows.find(({ status }) => status === wanted)?._count ?? 0;
    return {
      open: countOf('open'),
      inProcess: countOf('inProcess'),
      unknown: countOf('unknown'),
    };
  }

  async countFinishedTasks(
    warehouseCodes: readonly string[],
    { from, to }: Period,
  ): Promise<FinishedTasks> {
    const [counts] = await this.database.client.$queryRaw<FinishedTasks[]>`
      SELECT
        (
          SELECT count(*)::int FROM warehouse_tasks
          WHERE warehouse_code = ANY(${warehouseCodes}) AND status = 'confirmed'
            AND confirmed_at >= ${from} AND confirmed_at < ${to}
        ) AS confirmed,
        (
          SELECT count(*)::int FROM warehouse_tasks
          WHERE warehouse_code = ANY(${warehouseCodes}) AND status = 'canceled'
            AND canceled_at >= ${from} AND canceled_at < ${to}
        ) AS canceled`;
    return counts ?? { confirmed: 0, canceled: 0 };
  }

  async countConfirmedTasks(
    warehouseCodes: readonly string[],
    buckets: readonly Bucket[],
  ): Promise<TasksInBucket[]> {
    const period = periodOf(buckets);
    if (!period) {
      return [];
    }
    const rows = await this.database.client.$queryRaw<Raw<TasksInBucket>[]>`
      SELECT
        width_bucket(confirmed_at, ${startsOf(buckets)}::timestamptz[]) - 1 AS bucket,
        type::text,
        count(*)::int AS count
      FROM warehouse_tasks
      WHERE warehouse_code = ANY(${warehouseCodes}) AND status = 'confirmed'
        AND confirmed_at >= ${period.from} AND confirmed_at < ${period.to}
      GROUP BY 1, 2`;
    return rows.map(toTyped);
  }

  async countOpenTasksByAge(
    warehouseCodes: readonly string[],
    now: Date,
    limits: AgeLimits,
  ): Promise<TasksOfAge[]> {
    const seconds = limits.map((hours) => hours * SECONDS_PER_HOUR);
    const rows = await this.database.client.$queryRaw<Raw<TasksOfAge>[]>`
      SELECT
        width_bucket(
          extract(epoch FROM ${now}::timestamptz - created_at), ${seconds}::numeric[]
        ) AS "group",
        type::text,
        count(*)::int AS count,
        min(created_at) AS "oldestCreatedAt"
      FROM warehouse_tasks
      WHERE warehouse_code = ANY(${warehouseCodes})
        AND status = ANY(${OPEN_LABELS}::warehouse_task_status[])
        AND deleted_at IS NULL
      GROUP BY 1, 2`;
    return rows.map(toTyped);
  }

  async measureCycleTimes(
    warehouseCodes: readonly string[],
    buckets: readonly Bucket[],
  ): Promise<CycleTimes[]> {
    const period = periodOf(buckets);
    if (!period) {
      return [];
    }
    const rows = await this.database.client.$queryRaw<Raw<CycleTimes>[]>`
      SELECT
        bucket,
        type::text,
        count(*)::int AS count,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY seconds) AS "medianSeconds",
        percentile_cont(0.9) WITHIN GROUP (ORDER BY seconds) AS "p90Seconds"
      FROM (
        SELECT
          width_bucket(confirmed_at, ${startsOf(buckets)}::timestamptz[]) - 1 AS bucket,
          type,
          extract(epoch FROM confirmed_at - created_at)::float8 AS seconds
        FROM warehouse_tasks
        WHERE warehouse_code = ANY(${warehouseCodes}) AND status = 'confirmed'
          AND confirmed_at >= ${period.from} AND confirmed_at < ${period.to}
      ) AS tasks
      GROUP BY GROUPING SETS ((bucket, type), (type))
      ORDER BY tasks.type`;
    return rows.map(toTyped);
  }
}

function toTyped<T extends { readonly type: string }>(
  row: T,
): Omit<T, 'type'> & { readonly type: WarehouseTaskType } {
  return { ...row, type: TYPES.get(row.type) ?? 'unknown' };
}

function startsOf(buckets: readonly Bucket[]): Date[] {
  return buckets.map(({ startsAt }) => startsAt);
}

function periodOf(buckets: readonly Bucket[]): Period | undefined {
  const [first, last] = [buckets[0], buckets.at(-1)];
  return first && last && { from: first.startsAt, to: last.endsAt };
}
