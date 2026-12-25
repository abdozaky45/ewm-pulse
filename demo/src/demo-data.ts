import { stockHistoryOf } from '@ewm-pulse/sap-mock';
import { Redis } from 'ioredis';
import pg from 'pg';

import type { Settings } from './settings.ts';

const DAYS_OF_HISTORY = 30;
const DAY_MS = 24 * 60 * 60_000;

/**
 * Begins with nothing. The mock starts a day ago, so with the data of an earlier demo, nothing new would appear until
 * it has caught up with it.
 */
export async function forgetLastDemo({ databaseUrl, redisUrl }: Settings): Promise<void> {
  const url = new URL(databaseUrl);
  const database = url.pathname.slice(1);
  // A database can't be removed by somebody who is connected to it.
  url.pathname = 'postgres';
  await withDatabase(url.href, (client) =>
    client.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(database)} WITH (FORCE)`),
  );

  const redis = new Redis(redisUrl);
  try {
    await redis.flushdb();
  } finally {
    redis.disconnect();
  }
}

/** The stock of the last 30 days, which nobody has synced. Otherwise its chart would begin today. */
export async function addStockHistory({
  databaseUrl,
  timeZone,
  seed,
  size,
}: Settings): Promise<void> {
  const history = stockHistoryOf({ seed, size }, daysBefore(todayIn(timeZone)));

  await withDatabase(databaseUrl, (client) =>
    client.query(
      `INSERT INTO stock_daily_totals
         (warehouse_code, day, storage_type_code, product_code, unit, quantity, bin_count)
       SELECT "warehouseCode", day, "storageTypeCode", "productCode", unit, quantity, "binCount"
       FROM jsonb_to_recordset($1::jsonb) AS history (
         "warehouseCode" text, day date, "storageTypeCode" text, "productCode" text, unit text,
         quantity numeric, "binCount" integer
       )`,
      [JSON.stringify(history)],
    ),
  );
}

async function withDatabase(
  connectionString: string,
  work: (client: pg.Client) => Promise<unknown>,
): Promise<void> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await work(client);
  } finally {
    await client.end();
  }
}

/** The days up to yesterday. The API adds today by itself. */
function daysBefore(today: string): string[] {
  return Array.from({ length: DAYS_OF_HISTORY }, (_, index) =>
    new Date(Date.parse(today) - (DAYS_OF_HISTORY - index) * DAY_MS).toISOString().slice(0, 10),
  );
}

function todayIn(timeZone: string): string {
  // The Canadian way to write a date is the one with the year first.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
