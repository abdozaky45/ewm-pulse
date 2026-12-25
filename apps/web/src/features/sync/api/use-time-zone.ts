import { useSyncStatus } from './use-sync-status';

/** Whose clocks to show times on: that of the warehouses, or of this computer until the API has said it. */
export function useTimeZone(): string {
  const { data } = useSyncStatus();
  return data?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}
