import type { SyncRun } from './sync-run';
import { latestOf } from './watermark';

/** `late` means that nothing has failed, but that nothing has happened for too long either. */
export const SYNC_HEALTHS = ['neverSynced', 'upToDate', 'late', 'failed'] as const;
export type SyncHealth = (typeof SYNC_HEALTHS)[number];

export interface SyncFailure {
  /** `null` when it has to do with all warehouses. */
  readonly warehouseCode: string | null;
  readonly error: string;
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
    failures: failures.map(({ warehouseCode, error }) => ({ warehouseCode, error: error ?? '' })),
  };
}

function judge(hasFailed: boolean, lagMs: number | null, everyMs: number): SyncHealth {
  if (hasFailed) {
    return 'failed';
  }
  if (lagMs === null) {
    return 'neverSynced';
  }
  // It has missed at least one turn.
  return lagMs > 2 * everyMs ? 'late' : 'upToDate';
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
