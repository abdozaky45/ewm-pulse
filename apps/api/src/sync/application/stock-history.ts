import type { AppConfig } from '../../shared/config/app-config';
import { addDays, daysBetween, localTimeOf, startOfDay } from '../../shared/time/local-time';
import type { PhysicalStockStore } from '../ports/record-stores.port';

/**
 * Keeps the history of the stock small: the snapshots of a finished day become one total, and what is too old is
 * removed. It looks for every finished day without a total, so it doesn't matter when it runs, or how often.
 */
export async function condenseStockHistory(
  store: PhysicalStockStore,
  { warehouseCode, now }: { readonly warehouseCode: string; readonly now: Date },
  { sync, timeZone }: AppConfig,
): Promise<void> {
  const today = localTimeOf(now, timeZone).date;

  const oldest = await store.findOldestSnapshot(warehouseCode);
  if (oldest) {
    const finishedDays = daysBetween(oldest, startOfDay(today, timeZone), timeZone);
    await store.addDailyTotals(warehouseCode, finishedDays);
  }

  // Only now, because the totals come from the snapshots.
  const oldestSnapshot = new Date(now.getTime() - sync.stockRetentionMs);
  await store.removeSnapshotsBefore(warehouseCode, oldestSnapshot);
  await store.removeDailyTotalsBefore(warehouseCode, addDays(today, -sync.stockDailyRetentionDays));
}
