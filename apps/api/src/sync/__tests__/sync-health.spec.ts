import { freshnessOf, type HealthQuestion, reportHealth } from '../domain/sync-health';
import type { SyncRun, SyncRunStatus } from '../domain/sync-run';

const MINUTE = 60_000;
const NOW = new Date('2026-03-18T12:00:00Z');
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * MINUTE);

/** Every run takes one minute. */
function run(status: SyncRunStatus, minutesAgo: number, warehouseCode: string | null): SyncRun {
  return {
    id: `${status}-${String(minutesAgo)}`,
    adapter: 'mock',
    entity: 'storageBins',
    mode: 'delta',
    warehouseCode,
    status,
    startedAt: ago(minutesAgo),
    finishedAt: status === 'running' ? null : ago(minutesAgo - 1),
    durationMs: status === 'running' ? null : MINUTE,
    error: status === 'failed' ? `Failed ${String(minutesAgo)} minutes ago.` : null,
    errorCode: status === 'failed' ? 'SAP_TIMEOUT' : null,
    counts: { fetched: 0, stored: 0, skipped: 0, deleted: 0 },
  };
}

const report = (latestRuns: SyncRun[], question: Partial<HealthQuestion> = {}) =>
  reportHealth({
    latestRuns,
    warehouseCodes: ['WH01', 'WH02'],
    everyMs: 10 * MINUTE,
    now: NOW,
    ...question,
  });

it('is up to date when every warehouse is, and as recent as the oldest of them', () => {
  expect(report([run('succeeded', 9, 'WH01'), run('succeeded', 4, 'WH02')])).toEqual({
    health: 'upToDate',
    isRunning: false,
    lastSuccessAt: ago(8),
    lastAttemptAt: ago(4),
    lagMs: 8 * MINUTE,
    failures: [],
  });
});

it('is not synced yet while a warehouse is missing', () => {
  expect(report([])).toMatchObject({ health: 'neverSynced', lastAttemptAt: null, lagMs: null });
  expect(report([run('succeeded', 4, 'WH01'), run('running', 1, 'WH02')])).toMatchObject({
    health: 'neverSynced',
    isRunning: true,
    lastSuccessAt: null,
    lastAttemptAt: ago(1),
  });
  expect(report([], { warehouseCodes: [] }).health).toBe('neverSynced');
});

it('is late once it has missed a turn', () => {
  const runs = (minutesAgo: number) => [
    run('succeeded', minutesAgo, 'WH01'),
    run('succeeded', 1, 'WH02'),
  ];

  expect(report(runs(21)).health).toBe('upToDate');
  expect(report(runs(22)).health).toBe('late');
});

it('has failed when one warehouse has, although the other one is fine', () => {
  expect(
    report([run('succeeded', 15, 'WH01'), run('failed', 5, 'WH01'), run('succeeded', 5, 'WH02')]),
  ).toMatchObject({
    health: 'failed',
    lastSuccessAt: ago(14),
    failures: [{ warehouseCode: 'WH01', error: 'Failed 5 minutes ago.', errorCode: 'SAP_TIMEOUT' }],
  });
});

it('forgets a failure after the next success of that warehouse', () => {
  const runs = [run('failed', 9, 'WH01'), run('succeeded', 5, 'WH01'), run('succeeded', 5, 'WH02')];

  expect(report(runs)).toMatchObject({ health: 'upToDate', failures: [] });
});

it('forgets a failure to find the warehouses after the next success of any', () => {
  const others = [run('succeeded', 12, 'WH01'), run('succeeded', 11, 'WH02')];

  expect(report([run('failed', 5, null), ...others])).toMatchObject({
    health: 'failed',
    failures: [{ warehouseCode: null }],
  });
  expect(report([run('failed', 15, null), ...others]).health).toBe('upToDate');
});

it('judges the list of warehouses by its own runs', () => {
  expect(report([run('succeeded', 4, null)], { warehouseCodes: [null] }).health).toBe('upToDate');
});

describe('the freshness of several entities', () => {
  it('is that of the oldest one, and ends when the first one is late', () => {
    expect(
      freshnessOf([
        { lastSuccessAt: ago(10), everyMs: 30 * MINUTE },
        { lastSuccessAt: ago(1), everyMs: 2 * MINUTE },
      ]),
    ).toEqual({ asOf: ago(10), lateAfter: new Date(ago(1).getTime() + 4 * MINUTE) });
  });

  it('is unknown while one of them was never synced', () => {
    const everyMs = 2 * MINUTE;

    expect(
      freshnessOf([
        { lastSuccessAt: ago(1), everyMs },
        { lastSuccessAt: null, everyMs },
      ]),
    ).toEqual({ asOf: null, lateAfter: null });
  });
});
