import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import type { Prisma, SyncRun as SyncRunRow } from '../../shared/database/generated/client';
import type { SyncRun } from '../domain/sync-run';
import {
  type NewSyncRun,
  type SyncRunFilter,
  type SyncRunOutcome,
  SyncRunRepository,
} from '../ports/sync-run.repository.port';

@Injectable()
export class PrismaSyncRunRepository extends SyncRunRepository {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  async start(run: NewSyncRun): Promise<{ id: string }> {
    await this.database.client.syncRun.updateMany({
      where: { entity: run.entity, status: 'running' },
      data: {
        status: 'failed',
        finishedAt: run.startedAt,
        error: 'The API stopped before the run had finished.',
        errorCode: 'SYNC_INTERRUPTED',
      },
    });
    return this.database.client.syncRun.create({ data: run, select: { id: true } });
  }

  async finish(
    id: string,
    { finishedAt, durationMs, counts, error, errorCode }: SyncRunOutcome,
  ): Promise<void> {
    await this.database.client.syncRun.update({
      where: { id },
      data: {
        status: error === undefined ? 'succeeded' : 'failed',
        error: error ?? null,
        errorCode: errorCode ?? null,
        finishedAt,
        durationMs,
        fetchedCount: counts.fetched,
        storedCount: counts.stored,
        skippedCount: counts.skipped,
        deletedCount: counts.deleted,
      },
    });
  }

  async findLatest(): Promise<SyncRun[]> {
    const { client } = this.database;
    // One look into the index for each. DISTINCT ON would read a month of runs.
    const latest = await client.$queryRaw<{ id: string }[]>`
      WITH wanted AS (
        SELECT entity, status
        FROM unnest(enum_range(NULL::sync_entity)) AS entity
        CROSS JOIN unnest(enum_range(NULL::sync_run_status)) AS status
      )
      SELECT run.id
      FROM wanted
      CROSS JOIN warehouses
      CROSS JOIN LATERAL (
        SELECT id FROM sync_runs
        WHERE sync_runs.entity = wanted.entity
          AND sync_runs.warehouse_code = warehouses.warehouse_code
          AND sync_runs.status = wanted.status
        ORDER BY started_at DESC
        LIMIT 1
      ) AS run
      WHERE warehouses.deleted_at IS NULL
      UNION ALL
      SELECT run.id
      FROM wanted
      CROSS JOIN LATERAL (
        SELECT id FROM sync_runs
        WHERE sync_runs.entity = wanted.entity
          AND sync_runs.warehouse_code IS NULL
          AND sync_runs.status = wanted.status
        ORDER BY started_at DESC
        LIMIT 1
      ) AS run`;

    const rows = await client.syncRun.findMany({
      where: { id: { in: latest.map(({ id }) => id) } },
    });
    return rows.map(toSyncRun);
  }

  async list(
    filter: SyncRunFilter,
    { skip, take }: { readonly skip: number; readonly take: number },
  ): Promise<SyncRun[]> {
    const rows = await this.database.client.syncRun.findMany({
      where: toWhere(filter),
      // Several runs can start in the same millisecond, and IDs are in the order of time, too.
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
    });
    return rows.map(toSyncRun);
  }

  async count(filter: SyncRunFilter): Promise<number> {
    return this.database.client.syncRun.count({ where: toWhere(filter) });
  }

  async removeStartedBefore(
    { entity, warehouseCode }: Pick<SyncRun, 'entity' | 'warehouseCode'>,
    time: Date,
  ): Promise<void> {
    await this.database.client.syncRun.deleteMany({
      where: { entity, warehouseCode, startedAt: { lt: time } },
    });
  }
}

function toWhere({ entity, status }: SyncRunFilter): Prisma.SyncRunWhereInput {
  return { ...(entity && { entity }), ...(status && { status }) };
}

function toSyncRun({
  fetchedCount,
  storedCount,
  skippedCount,
  deletedCount,
  ...run
}: SyncRunRow): SyncRun {
  return {
    ...run,
    counts: {
      fetched: fetchedCount,
      stored: storedCount,
      skipped: skippedCount,
      deleted: deletedCount,
    },
  };
}
