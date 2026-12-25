import { ApiError } from '@/shared/api/api-error';

/** What a query hook returns, as far as a component looks at it. For tests that replace the hook. */
export interface QueryStub<T> {
  readonly data: T | undefined;
  readonly error: ApiError | null;
  readonly refetch: () => Promise<unknown>;
  readonly isPlaceholderData: boolean;
}

const refetch = () => Promise.resolve();

export function loaded<T>(data: T, isPlaceholderData = false): QueryStub<T> {
  return { data, error: null, refetch, isPlaceholderData };
}

export const loading: QueryStub<never> = {
  data: undefined,
  error: null,
  refetch,
  isPlaceholderData: false,
};

/** A failed request, with a `refetch` to look at. */
export function failed(onRefetch: () => Promise<unknown> = refetch): QueryStub<never> {
  const error = new ApiError('Something went wrong on our side.', {
    code: 'INTERNAL_ERROR',
    status: 500,
    requestId: 'request-1',
  });
  return { data: undefined, error, refetch: onRefetch, isPlaceholderData: false };
}

/** What every answer says about itself. */
export const FRESH = {
  asOf: '2026-03-18T11:58:00.000Z',
  stale: false,
  timeZone: 'Europe/Berlin',
} as const;
