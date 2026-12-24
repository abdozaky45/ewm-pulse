import type { SyncEntity, SyncMode } from '../domain/sync-run';

export interface SyncJob {
  readonly entity: SyncEntity;
  readonly mode: SyncMode;
  /** Set when only some warehouses are left to do. */
  readonly warehouseCodes?: readonly string[];
}

/** Runs jobs in the background, never two of the same entity at the same time. */
export abstract class QueuePort {
  /**
   * Starts to take jobs, and repeats one per entry. When a handler fails, the job is tried again later. Doesn't
   * wait for the queue to be reachable.
   *
   * @param handler should stop soon when the signal is aborted.
   */
  abstract start(
    schedule: readonly { readonly job: SyncJob; readonly everyMs: number }[],
    handler: (job: SyncJob, signal: AbortSignal) => Promise<void>,
  ): void;

  /**
   * Adds a job, unless the same one is waiting or running already.
   *
   * @returns whether it was added.
   */
  abstract add(job: SyncJob): Promise<boolean>;
}
