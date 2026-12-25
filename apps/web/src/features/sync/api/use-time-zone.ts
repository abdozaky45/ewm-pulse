import { useSyncStatus } from './use-sync-status';

/** Whose clocks to show times on: those that the API is set to, or UTC, which is its default, until it has said so. */
export function useTimeZone(): string {
  const { data } = useSyncStatus();
  return data?.timeZone ?? 'UTC';
}
