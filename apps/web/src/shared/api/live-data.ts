import { keepPreviousData } from '@tanstack/react-query';

/**
 * How everything that comes from the sync stays up to date. Tasks are synced every two minutes, so once a minute
 * shows them soon enough. A hidden tab asks nothing, and asks at once when somebody looks at it again. While another
 * filter loads, the numbers of the one before stay.
 */
export const LIVE_DATA = {
  refetchInterval: 60_000,
  refetchIntervalInBackground: false,
  refetchOnWindowFocus: 'always',
  placeholderData: keepPreviousData,
} as const;
