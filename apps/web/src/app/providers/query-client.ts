import { MutationCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { ApiError, NETWORK_ERROR } from '@/shared/api/api-error';
import { describeError } from '@/shared/api/describe-error';

const MAX_RETRIES = 2;
const STALE_AFTER_MS = 30_000;

/** Repeating the request helps only when the fault is not in the request itself. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isTemporary =
    error instanceof ApiError &&
    (error.code === NETWORK_ERROR || (error.status !== undefined && error.status >= 500));
  return isTemporary && failureCount < MAX_RETRIES;
}

/**
 * The error policy of the app. A failed query is shown where its data would be, by the component
 * that uses it. A failed mutation is shown as a toast from here, and only from here: the cache
 * reports each failure once, however many components use the mutation.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    mutationCache: new MutationCache({
      onError: (error) => {
        const { message, requestId } = describeError(error);
        toast.error(message, { ...(requestId && { description: `Request ID: ${requestId}` }) });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: STALE_AFTER_MS,
        retry: shouldRetry,
        // By default a query waits while the browser is offline, which looks like endless loading.
        networkMode: 'always',
      },
      mutations: { networkMode: 'always' },
    },
  });
}
