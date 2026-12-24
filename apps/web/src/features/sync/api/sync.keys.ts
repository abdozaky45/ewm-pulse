import type { SyncRunsQuery } from './use-sync-runs';

/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const syncKeys = {
  all: ['sync'] as const,
  sapStatus: () => [...syncKeys.all, 'sap-status'] as const,
  status: () => [...syncKeys.all, 'status'] as const,
  /** For all lists of runs, whatever their filters. */
  runs: () => [...syncKeys.all, 'runs'] as const,
  runsPage: (query: SyncRunsQuery) => [...syncKeys.runs(), query] as const,
};
