import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/shared/api/api-error';
import { api } from '@/shared/api/client';

import type { Dependency, Readiness } from '../types/readiness';
import { systemStatusKeys } from './system-status.keys';

const POLL_EVERY_MS = 10_000;

/** "Not ready" arrives as an error, but it is an answer: it says which dependencies are down. */
async function fetchReadiness(signal: AbortSignal): Promise<Readiness> {
  try {
    await api.get('/health/ready', { signal });
    return { state: 'healthy', down: [] };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_READY') {
      return { state: 'degraded', down: error.details.map(({ path }) => path as Dependency) };
    }
    throw error;
  }
}

/** `GET /health/ready`, repeated while the component is on the screen. */
export function useReadiness() {
  return useQuery({
    queryKey: systemStatusKeys.readiness(),
    queryFn: ({ signal }) => fetchReadiness(signal),
    staleTime: 0,
    refetchInterval: POLL_EVERY_MS,
    // The next poll is the retry. Waiting for more would only delay the bad news.
    retry: false,
  });
}
