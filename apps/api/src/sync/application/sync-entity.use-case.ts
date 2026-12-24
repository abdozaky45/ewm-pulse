import { Injectable, Logger } from '@nestjs/common';

import { SapEwmPort } from '../../ewm';
import { Clock } from '../../shared/clock/clock';
import { Errors } from '../../shared/errors/errors';
import { IncompleteJobError, type SyncJob } from '../ports/queue.port';
import { RecordStores } from '../ports/record-stores.port';
import { SyncRunRepository } from '../ports/sync-run.repository.port';
import { explainFailure, logFailure } from './explain-failure';
import { RunSyncUseCase } from './run-sync.use-case';

/** Syncs one entity in all warehouses, one after the other. */
@Injectable()
export class SyncEntityUseCase {
  private readonly logger = new Logger(SyncEntityUseCase.name);

  constructor(
    private readonly sap: SapEwmPort,
    private readonly stores: RecordStores,
    private readonly runs: SyncRunRepository,
    private readonly runSync: RunSyncUseCase,
    private readonly clock: Clock,
  ) {}

  /** @throws {IncompleteJobError} when it failed for some warehouses. The others are up to date. */
  async execute(job: SyncJob, signal?: AbortSignal): Promise<void> {
    if (job.entity === 'warehouses') {
      await this.runSync.execute({ ...job, warehouseCode: null, signal });
      return;
    }

    const failed: string[] = [];
    let firstError: unknown;
    for (const warehouseCode of job.warehouseCodes ?? (await this.findWarehouses(job))) {
      try {
        signal?.throwIfAborted();
        await this.runSync.execute({ ...job, warehouseCode, signal });
      } catch (error) {
        failed.push(warehouseCode);
        firstError ??= error;
      }
    }
    if (failed.length > 0) {
      throw new IncompleteJobError({ ...job, warehouseCodes: failed }, firstError);
    }
  }

  /** Asks SAP only while we don't know any. That is when everything is synced for the first time. */
  private async findWarehouses(job: SyncJob): Promise<string[]> {
    const known = await this.stores.warehouses.listCodes();
    if (known.length > 0) {
      return known;
    }

    const startedAt = this.clock.now();
    try {
      const codes: string[] = [];
      for await (const page of this.sap.listWarehouses()) {
        codes.push(...page.map(({ warehouseCode }) => warehouseCode));
      }
      if (codes.length === 0) {
        throw Errors.unavailable('SAP has no warehouses for us.', { code: 'SAP_NO_WAREHOUSES' });
      }
      return codes;
    } catch (error) {
      logFailure(this.logger, `${job.entity}, because the warehouses are not known`, error);
      await this.recordFailure(job, startedAt, error);
      throw error;
    }
  }

  /** There is no run yet that could say why there is none. */
  private async recordFailure(
    { entity, mode }: SyncJob,
    startedAt: Date,
    error: unknown,
  ): Promise<void> {
    const finishedAt = this.clock.now();
    const { adapter } = this.sap.source;
    const { id } = await this.runs.start({ adapter, entity, mode, warehouseCode: null, startedAt });
    await this.runs.finish(id, {
      finishedAt,
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      counts: { fetched: 0, stored: 0, skipped: 0, deleted: 0 },
      error: explainFailure(error),
    });
  }
}
