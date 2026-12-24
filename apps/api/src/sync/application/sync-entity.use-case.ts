import { Injectable, Logger } from '@nestjs/common';

import { SapEwmPort } from '../../ewm';
import { Clock } from '../../shared/clock/clock';
import { AppError } from '../../shared/errors/app-error';
import { Errors } from '../../shared/errors/errors';
import type { SyncJob } from '../ports/queue.port';
import { RecordStores } from '../ports/record-stores.port';
import { SyncRunRepository } from '../ports/sync-run.repository.port';
import { explainFailure } from './explain-failure';
import { RunSyncUseCase } from './run-sync.use-case';

/** The warehouses for which a job has to be done again. */
export class IncompleteSyncError extends Error {
  constructor(
    readonly warehouseCodes: readonly string[],
    cause: unknown,
  ) {
    super('The sync did not succeed for every warehouse', { cause });
    this.name = 'IncompleteSyncError';
  }
}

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

  /** @throws {IncompleteSyncError} when it failed for some warehouses. The others are up to date. */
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
        this.log(job, warehouseCode, error);
        failed.push(warehouseCode);
        firstError ??= error;
      }
    }
    if (failed.length > 0) {
      throw new IncompleteSyncError(failed, firstError);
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

  private log({ entity }: SyncJob, warehouseCode: string, error: unknown): void {
    const { code, diagnostics, cause } =
      error instanceof AppError
        ? error
        : { code: 'UNEXPECTED', diagnostics: undefined, cause: error };
    this.logger.warn({
      msg: `Could not sync ${entity} of ${warehouseCode}: ${code}`,
      diagnostics,
      err: cause,
    });
  }
}
