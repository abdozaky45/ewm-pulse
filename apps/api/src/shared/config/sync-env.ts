import { z } from 'zod';

import { type Weekday, WEEKDAYS } from '../time/local-time';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Not z.coerce.boolean(), which takes "false" for true.
const flag = z.enum(['true', 'false']).transform((value) => value === 'true');
const wholeNumber = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
const everyMinutes = (minutes: number) => wholeNumber(1, 24 * 60).default(minutes);
const weekdays = z
  .string()
  .transform((value) => value.split(',').map((day) => day.trim().toLowerCase()))
  .refine((days): days is Weekday[] => days.every((day) => WEEKDAYS.some((it) => it === day)), {
    error: 'must be weekdays, separated by commas, such as monday,thursday',
  });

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
  SYNC_FULL_WEEKDAYS: weekdays.default(['sunday']),
  SYNC_FULL_HOUR: wholeNumber(0, 23).default(2),
  SYNC_OVERLAP_MINUTES: wholeNumber(0, 24 * 60).default(5),
  SYNC_STOCK_RETENTION_DAYS: wholeNumber(1, 3650).default(30),
  SYNC_STOCK_DAILY_RETENTION_DAYS: wholeNumber(1, 3650).default(365),
};

type SyncEnv = z.infer<z.ZodObject<typeof syncEnv>>;

export function toSyncConfig(
  env: SyncEnv,
  { isProduction, timeZone }: { readonly isProduction: boolean; readonly timeZone: string },
) {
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
    /** For orders, tasks and deliveries. */
    fullSyncSchedule: { weekdays: env.SYNC_FULL_WEEKDAYS, hour: env.SYNC_FULL_HOUR, timeZone },
    overlapMs: env.SYNC_OVERLAP_MINUTES * MINUTE,
    /** Of every single snapshot. */
    stockRetentionMs: env.SYNC_STOCK_RETENTION_DAYS * DAY,
    /** Of one total per day. */
    stockDailyRetentionDays: env.SYNC_STOCK_DAILY_RETENTION_DAYS,
  } as const;
}

export type SyncConfig = ReturnType<typeof toSyncConfig>;
