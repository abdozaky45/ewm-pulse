import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { syncKeys } from './sync.keys';

/** The API asks SAP no more often than every 10 seconds, and the status rarely changes. */
const POLL_EVERY_MS = 30_000;

/** `GET /api/v1/sap/status`, repeated while the component is on the screen. */
export function useSapStatus() {
  return useQuery({
    queryKey: syncKeys.sapStatus(),
    queryFn: ({ signal }) => api.get('/api/v1/sap/status', { signal }),
    staleTime: 0,
    refetchInterval: POLL_EVERY_MS,
    // The next poll is the retry. Waiting for more would only delay the bad news.
    retry: false,
  });
}
