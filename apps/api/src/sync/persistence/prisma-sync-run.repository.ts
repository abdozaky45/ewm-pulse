import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import type { SyncRun } from '../domain/sync-run';
import {
  type NewSyncRun,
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
      },
    });
    return this.database.client.syncRun.create({ data: run, select: { id: true } });
  }

  async finish(
    id: string,
    { finishedAt, durationMs, counts, error }: SyncRunOutcome,
  ): Promise<void> {
    await this.database.client.syncRun.update({
      where: { id },
      data: {
        status: error === undefined ? 'succeeded' : 'failed',
        error: error ?? null,
        finishedAt,
        durationMs,
        fetchedCount: counts.fetched,
        storedCount: counts.stored,
        skippedCount: counts.skipped,
        deletedCount: counts.deleted,
      },
    });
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
