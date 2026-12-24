import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { pollInterval } from './polling';
import { syncKeys } from './sync.keys';

/** `GET /api/v1/sync/status`, repeated while the component is on the screen. */
export function useSyncStatus() {
  return useQuery({
    queryKey: syncKeys.status(),
    queryFn: ({ signal }) => api.get('/api/v1/sync/status', { signal }),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      pollInterval(state.data?.entities.some(({ isRunning }) => isRunning)),
    // The next poll is the retry. Waiting for more would only delay the bad news.
    retry: false,
  });
}
