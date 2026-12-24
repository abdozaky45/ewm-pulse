import type { SyncEntity, SyncMode } from '../domain/sync-run';

export interface SyncJob {
  readonly entity: SyncEntity;
  readonly mode: SyncMode;
  /** Set when only some warehouses are left to do. */
  readonly warehouseCodes?: readonly string[];
}

/** Says what is left of a job, so that the next attempt does only that. */
export class IncompleteJobError extends Error {
  constructor(
    readonly remaining: SyncJob,
    cause: unknown,
  ) {
    super('A part of the job is left', { cause });
    this.name = 'IncompleteJobError';
  }
}

/** Runs jobs in the background, never two of the same entity at the same time. */
export abstract class QueuePort {
  /**
   * Starts to take jobs, and repeats each of these. When a handler fails, the job is tried again later. Doesn't
   * wait for the queue to be reachable.
   *
   * @param handler should stop soon when the signal is aborted. It can throw an `IncompleteJobError`.
   */
  abstract start(
    schedule: readonly { readonly job: SyncJob; readonly everyMs: number }[],
    handler: (job: SyncJob, signal: AbortSignal) => Promise<void>,
  ): void;

  /**
   * Adds a job, unless the same one was added before and has not finished yet.
   *
   * @returns whether it was added.
   */
  abstract add(job: SyncJob): Promise<boolean>;
}
