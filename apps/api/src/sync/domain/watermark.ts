import type { SyncMode } from './sync-run';

/** How far one entity of one warehouse is synced. */
export interface Watermark {
  /** Every change up to this time is stored. In SAP's time, whose clock may differ from ours. */
  readonly highWaterMark: Date;
  readonly lastFullSyncAt: Date;
}

export interface RunRequest {
  readonly requestedMode: SyncMode;
  /** `undefined` before the first successful run. */
  readonly watermark: Watermark | undefined;
  readonly now: Date;
  /** How much to read again. SAP may store a change a little later than the time in it says. */
  readonly overlapMs: number;
  /** For entities whose changes don't tell everything. */
  readonly fullSyncEveryMs?: number | undefined;
}

export interface RunPlan {
  readonly mode: SyncMode;
  /** Set for a delta. */
  readonly changedSince?: Date;
}

/** Decides whether to read only the changes, and from when on. */
export function planRun({
  requestedMode,
  watermark,
  now,
  overlapMs,
  fullSyncEveryMs = Infinity,
}: RunRequest): RunPlan {
  if (requestedMode === 'full' || !watermark) {
    return { mode: 'full' };
  }
  const sinceFullSync = now.getTime() - watermark.lastFullSyncAt.getTime();
  if (sinceFullSync >= fullSyncEveryMs) {
    return { mode: 'full' };
  }
  return {
    mode: 'delta',
    changedSince: new Date(watermark.highWaterMark.getTime() - overlapMs),
  };
}

export interface FinishedRead {
  readonly mode: SyncMode;
  /** Before the first request. */
  readonly startedAt: Date;
  /** The latest change among the records, or `null` when there was none. */
  readonly latestChange: Date | null;
}

/**
 * The watermark after a run that has read everything.
 *
 * It is the latest change that was seen, and not the time of the run, so it doesn't matter when our clock is
 * ahead of SAP's. But it is never later than the start of the run: a record can change while we read the
 * others, after its own page was read.
 */
export function advanceWatermark(
  previous: Watermark | undefined,
  { mode, startedAt, latestChange }: FinishedRead,
): Watermark {
  const seen = earlier(latestChange ?? previous?.highWaterMark ?? startedAt, startedAt);
  return {
    highWaterMark: previous ? later(previous.highWaterMark, seen) : seen,
    lastFullSyncAt: mode === 'full' || !previous ? startedAt : previous.lastFullSyncAt,
  };
}

/** The latest of the times that are known, or `null`. */
export function latestOf(times: readonly (Date | null)[]): Date | null {
  return times.reduce<Date | null>(
    (latest, time) => (latest && time ? later(latest, time) : (latest ?? time)),
    null,
  );
}

function earlier(a: Date, b: Date): Date {
  return a <= b ? a : b;
}

function later(a: Date, b: Date): Date {
  return a >= b ? a : b;
}
