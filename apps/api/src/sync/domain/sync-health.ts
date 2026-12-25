import type { SyncRun } from './sync-run';
import { latestOf } from './watermark';

/** `late` means that nothing has failed, but that nothing has happened for too long either. */
export const SYNC_HEALTHS = ['neverSynced', 'upToDate', 'late', 'failed'] as const;
export type SyncHealth = (typeof SYNC_HEALTHS)[number];

export interface SyncFailure {
  /** `null` when it has to do with all warehouses. */
  readonly warehouseCode: string | null;
  readonly error: string;
  /** The same for a program. `null` for a run from before there were codes. */
  readonly errorCode: string | null;
}

export interface HealthReport {
  readonly health: SyncHealth;
  readonly isRunning: boolean;
  /** Our data is at least as recent as this, in every warehouse. */
  readonly lastSuccessAt: Date | null;
  readonly lastAttemptAt: Date | null;
  readonly lagMs: number | null;
  readonly failures: readonly SyncFailure[];
}

/** The age of data that was made from several entities. */
export interface Freshness {
  /** All of it is at least as recent as this. `null` when some of it was never synced. */
  readonly asOf: Date | null;
  /** From then on, some of it is late, unless there is another sync before. */
  readonly lateAfter: Date | null;
}

export interface HealthQuestion {
  /** Of one entity: the latest run of each status, for each warehouse. */
  readonly latestRuns: readonly SyncRun[];
  /** Whose data we need. `[null]` for the list of warehouses. */
  readonly warehouseCodes: readonly (string | null)[];
  readonly everyMs: number;
  readonly now: Date;
}

/** An entity is only as good as its worst warehouse. */
export function reportHealth({
  latestRuns,
  warehouseCodes,
  everyMs,
  now,
}: HealthQuestion): HealthReport {
  const successes = latestRuns.filter(({ status }) => status === 'succeeded');
  const failures = latestRuns.filter(
    (run) => run.status === 'failed' && !successes.some((success) => makesUpFor(success, run)),
  );
  const successTimes = warehouseCodes.map(
    (code) => successes.find(({ warehouseCode }) => warehouseCode === code)?.finishedAt ?? null,
  );
  const lastSuccessAt = earliestOf(successTimes);
  const lagMs = lastSuccessAt && Math.max(0, now.getTime() - lastSuccessAt.getTime());

  return {
    health: judge(failures.length > 0, lagMs, everyMs),
    isRunning: latestRuns.some(({ status }) => status === 'running'),
    lastSuccessAt,
    lastAttemptAt: latestOf(latestRuns.map(({ startedAt }) => startedAt)),
    lagMs,
    failures: failures.map(({ warehouseCode, error, errorCode }) => ({
      warehouseCode,
      error: error ?? '',
      errorCode,
    })),
  };
}

function judge(hasFailed: boolean, lagMs: number | null, everyMs: number): SyncHealth {
  if (hasFailed) {
    return 'failed';
  }
  if (lagMs === null) {
    return 'neverSynced';
  }
  return lagMs > allowedLagMs(everyMs) ? 'late' : 'upToDate';
}

/** Whoever is later than this has missed at least one turn. */
function allowedLagMs(everyMs: number): number {
  return 2 * everyMs;
}

export function freshnessOf(
  entities: readonly { readonly lastSuccessAt: Date | null; readonly everyMs: number }[],
): Freshness {
  return {
    asOf: earliestOf(entities.map(({ lastSuccessAt }) => lastSuccessAt)),
    lateAfter: earliestOf(
      entities.map(
        ({ lastSuccessAt, everyMs }) =>
          lastSuccessAt && new Date(lastSuccessAt.getTime() + allowedLagMs(everyMs)),
      ),
    ),
  };
}

/** A run without a warehouse failed before it knew them, so any later success makes up for it. */
function makesUpFor(success: SyncRun, failure: SyncRun): boolean {
  return (
    success.startedAt > failure.startedAt &&
    (failure.warehouseCode === null || failure.warehouseCode === success.warehouseCode)
  );
}

/** `null` when one of them is missing, or when there are none. */
function earliestOf(times: readonly (Date | null)[]): Date | null {
  const [first = null, ...others] = times;
  return others.reduce<Date | null>(
    (earliest, time) => (earliest && time ? (time < earliest ? time : earliest) : null),
    first,
  );
}
