import { z } from 'zod';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Not z.coerce.boolean(), which takes "false" for true.
const flag = z.enum(['true', 'false']).transform((value) => value === 'true');
const wholeNumber = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
const everyMinutes = (minutes: number) => wholeNumber(1, 24 * 60).default(minutes);

export const syncEnv = {
  SYNC_ENABLED: flag.default(true),
  SYNC_MANUAL_TRIGGER_ENABLED: flag.optional(),
  SYNC_WAREHOUSES_EVERY_MINUTES: everyMinutes(60),
  SYNC_STORAGE_TYPES_EVERY_MINUTES: everyMinutes(60),
  SYNC_STORAGE_BINS_EVERY_MINUTES: everyMinutes(10),
  SYNC_WAREHOUSE_ORDERS_EVERY_MINUTES: everyMinutes(2),
  SYNC_WAREHOUSE_TASKS_EVERY_MINUTES: everyMinutes(2),
  SYNC_PHYSICAL_STOCK_EVERY_MINUTES: everyMinutes(30),
  SYNC_DELIVERY_ORDERS_EVERY_MINUTES: everyMinutes(5),
  SYNC_STORAGE_BINS_FULL_EVERY_HOURS: wholeNumber(1, 24 * 30).default(24),
  SYNC_OVERLAP_MINUTES: wholeNumber(0, 24 * 60).default(5),
  SYNC_STOCK_RETENTION_DAYS: wholeNumber(1, 3650).default(30),
};

type SyncEnv = z.infer<z.ZodObject<typeof syncEnv>>;

export function toSyncConfig(env: SyncEnv, { isProduction }: { isProduction: boolean }) {
  return {
    /** Whether this process syncs at all: on a schedule and by hand. */
    isEnabled: env.SYNC_ENABLED,
    /** Off in production by default, because the API can't tell yet who asks. */
    isManualTriggerEnabled: env.SYNC_ENABLED && (env.SYNC_MANUAL_TRIGGER_ENABLED ?? !isProduction),
    everyMs: {
      warehouses: env.SYNC_WAREHOUSES_EVERY_MINUTES * MINUTE,
      storageTypes: env.SYNC_STORAGE_TYPES_EVERY_MINUTES * MINUTE,
      storageBins: env.SYNC_STORAGE_BINS_EVERY_MINUTES * MINUTE,
      warehouseOrders: env.SYNC_WAREHOUSE_ORDERS_EVERY_MINUTES * MINUTE,
      warehouseTasks: env.SYNC_WAREHOUSE_TASKS_EVERY_MINUTES * MINUTE,
      physicalStock: env.SYNC_PHYSICAL_STOCK_EVERY_MINUTES * MINUTE,
      deliveryOrders: env.SYNC_DELIVERY_ORDERS_EVERY_MINUTES * MINUTE,
    },
    storageBinsFullEveryMs: env.SYNC_STORAGE_BINS_FULL_EVERY_HOURS * HOUR,
    overlapMs: env.SYNC_OVERLAP_MINUTES * MINUTE,
    stockRetentionMs: env.SYNC_STOCK_RETENTION_DAYS * DAY,
  } as const;
}

export type SyncConfig = ReturnType<typeof toSyncConfig>;
