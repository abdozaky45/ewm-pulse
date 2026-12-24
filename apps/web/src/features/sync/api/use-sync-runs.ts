import type { Schemas } from '@ewm-pulse/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { pollInterval } from './polling';
import { syncKeys } from './sync.keys';

const PAGE_SIZE = 20;

export interface SyncRunsQuery {
  readonly page: number;
  readonly entity?: Schemas['SyncEntity'] | undefined;
  readonly status?: Schemas['SyncRunStatus'] | undefined;
}

/** `GET /api/v1/sync/runs`, repeated, because new runs appear by themselves. */
export function useSyncRuns(query: SyncRunsQuery) {
  return useQuery({
    queryKey: syncKeys.runsPage(query),
    queryFn: ({ signal }) => {
      const { page, entity, status } = query;
      return api.get('/api/v1/sync/runs', {
        query: { page, pageSize: PAGE_SIZE, ...(entity && { entity }), ...(status && { status }) },
        signal,
      });
    },
    refetchInterval: ({ state }) =>
      pollInterval(state.data?.items.some(({ status }) => status === 'running')),
    // Shows the old page until the new one is there, so that the table doesn't jump.
    placeholderData: keepPreviousData,
  });
}
