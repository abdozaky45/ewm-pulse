import type { SyncCounts, SyncEntity, SyncRun, SyncRunStatus } from '../domain/sync-run';

export type NewSyncRun = Pick<
  SyncRun,
  'adapter' | 'entity' | 'mode' | 'warehouseCode' | 'startedAt'
>;

export interface SyncRunOutcome {
  readonly finishedAt: Date;
  readonly durationMs: number;
  readonly counts: SyncCounts;
  /** Why it failed. A run without an error has succeeded. */
  readonly error?: string;
}

export interface SyncRunFilter {
  readonly entity?: SyncEntity | undefined;
  readonly status?: SyncRunStatus | undefined;
}

export abstract class SyncRunRepository {
  /**
   * Notes that a run begins. There is at most one per entity at a time, so another one of the same entity that
   * still seems to be running was interrupted, and becomes a failed one.
   */
  abstract start(run: NewSyncRun): Promise<{ id: string }>;
  abstract finish(id: string, outcome: SyncRunOutcome): Promise<void>;
  abstract removeStartedBefore(
    run: Pick<SyncRun, 'entity' | 'warehouseCode'>,
    time: Date,
  ): Promise<void>;
}
