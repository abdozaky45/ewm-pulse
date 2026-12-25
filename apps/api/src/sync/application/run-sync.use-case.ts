import { Injectable, Logger } from '@nestjs/common';

import { SapEwmPort } from '../../ewm';
import { Clock } from '../../shared/clock/clock';
import { AppConfig } from '../../shared/config/app-config';
import { TransactionRunner } from '../../shared/database/transaction-runner.port';
import type { SyncEntity, SyncMode } from '../domain/sync-run';
import { advanceWatermark, latestOf, planRun } from '../domain/watermark';
import { DataVersions } from '../ports/data-versions.port';
import { type SyncRunOutcome, SyncRunRepository } from '../ports/sync-run.repository.port';
import { WatermarkRepository } from '../ports/watermark.repository.port';
import type { EntitySync } from './entity-sync';
import { EntitySyncs } from './entity-syncs';
import { explainFailure, logFailure } from './explain-failure';

/** Finished runs are kept for this long, so that the list doesn't grow forever. */
const KEEP_RUNS_FOR_MS = 30 * 24 * 60 * 60_000;

export interface SyncTarget {
  readonly entity: SyncEntity;
  /** `null` for the list of warehouses. */
  readonly warehouseCode: string | null;
}

export interface RunSyncCommand extends SyncTarget {
  /** A delta becomes a full sync when there is nothing yet to continue from. */
  readonly mode: SyncMode;
  /** Stops the run between two pages. */
  readonly signal?: AbortSignal | undefined;
}

/** Brings one entity of one warehouse up to date, and writes one run about it. */
@Injectable()
export class RunSyncUseCase {
  private readonly logger = new Logger(RunSyncUseCase.name);

  constructor(
    private readonly sap: SapEwmPort,
    private readonly syncs: EntitySyncs,
    private readonly runs: SyncRunRepository,
    private readonly watermarks: WatermarkRepository,
    private readonly versions: DataVersions,
    private readonly transactions: TransactionRunner,
    private readonly clock: Clock,
    private readonly config: AppConfig,
  ) {}

  /** @throws what went wrong, after writing it to the run. Pages that were stored by then stay. */
  async execute({ entity, warehouseCode, mode, signal }: RunSyncCommand): Promise<void> {
    const startedAt = this.clock.now();
    const start = performance.now();
    const sync = this.syncs.of(entity);
    const { adapter } = this.sap.source;
    const target = { adapter, entity, warehouseCode };
    const key = sync.hasChanges && warehouseCode ? { ...target, warehouseCode } : undefined;

    const watermark = key && (await this.watermarks.find(key));
    const plan = planRun({
      requestedMode: mode,
      watermark,
      now: startedAt,
      overlapMs: this.config.sync.overlapMs,
      needsFullSync: sync.needsFullSync,
    });
    const run = await this.runs.start({ ...target, mode: plan.mode, startedAt });

    const counts = { fetched: 0, stored: 0, skipped: 0, deleted: 0 };
    const outcome = (): SyncRunOutcome => ({
      finishedAt: this.clock.now(),
      durationMs: Math.round(performance.now() - start),
      counts: { ...counts, skipped: counts.fetched - counts.stored },
    });
    try {
      let latestChange: Date | null = null;
      const query = { warehouseCode, changedSince: plan.changedSince };
      for await (const page of sync.transfer(query, startedAt)) {
        counts.fetched += page.fetched;
        counts.stored += page.stored;
        latestChange = latestOf([latestChange, page.latestChange]);
        signal?.throwIfAborted();
      }

      // All of it or nothing: a watermark must never be ahead of what is stored.
      await this.transactions.run(async () => {
        const deleted =
          plan.mode === 'full' ? await sync.removeUnseen(warehouseCode, startedAt) : 0;
        await sync.complete?.(warehouseCode, startedAt);
        if (key) {
          const read = { mode: plan.mode, startedAt, latestChange };
          await this.watermarks.save(key, advanceWatermark(watermark, read));
        }
        const { counts: soFar, ...rest } = outcome();
        await this.runs.finish(run.id, { ...rest, counts: { ...soFar, deleted } });
      });
    } catch (error) {
      logFailure(this.logger, warehouseCode ? `${entity} of ${warehouseCode}` : entity, error);
      await this.recordFailure(run.id, outcome(), error);
      await this.announceChange(entity);
      throw error;
    }
    await this.cleanUp(sync, target);
    await this.announceChange(entity);
  }

  /** Comes last, or somebody would keep what was there before. A failed run can have changed something, too. */
  private async announceChange(entity: SyncEntity): Promise<void> {
    try {
      await this.versions.renew(entity);
    } catch (cause) {
      // Whoever keeps results also forgets them after a while.
      this.logger.warn({ msg: `Could not announce that ${entity} has changed`, err: cause });
    }
  }

  private async recordFailure(id: string, outcome: SyncRunOutcome, error: unknown): Promise<void> {
    try {
      await this.runs.finish(id, { ...outcome, error: explainFailure(error) });
    } catch (cause) {
      // The first error is the interesting one. The next run of this entity tidies up.
      this.logger.warn({
        msg: 'Could not write that a sync run has failed',
        runId: id,
        err: cause,
      });
    }
  }

  private async cleanUp(sync: EntitySync, { entity, warehouseCode }: SyncTarget): Promise<void> {
    const now = this.clock.now();
    try {
      await sync.cleanUp?.(warehouseCode, now);
      const oldest = new Date(now.getTime() - KEEP_RUNS_FOR_MS);
      await this.runs.removeStartedBefore({ entity, warehouseCode }, oldest);
    } catch (cause) {
      this.logger.warn({ msg: `Could not tidy up the old data of ${entity}`, err: cause });
    }
  }
}
