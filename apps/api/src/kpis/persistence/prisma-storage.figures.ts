import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import type { DailyQuantity, HistorySpan } from '../domain/stock-trend';
import {
  type BinCounts,
  StorageFigures,
  type StockInStorageType,
  type StockOfProduct,
} from '../ports/storage-figures.port';

@Injectable()
export class PrismaStorageFigures extends StorageFigures {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  /**
   * Asks the stock and not `storage_bins.is_empty`, which can be a day old.
   *
   * Bins and stock are put in one list and grouped, because PostgreSQL can't choose a slow plan for that. It would
   * compare every bin with every stock record for a join right after the first sync, when it has no statistics yet,
   * and for `IN` as soon as the stock is too large for a hash table in memory.
   */
  countBins(warehouseCodes: readonly string[]): Promise<BinCounts[]> {
    return this.database.client.$queryRaw<BinCounts[]>`
      SELECT
        warehouse_code AS "warehouseCode",
        storage_type_code AS "storageTypeCode",
        count(*)::int AS "totalBins",
        (count(*) FILTER (WHERE has_stock))::int AS "occupiedBins"
      FROM (
        SELECT
          warehouse_code,
          max(storage_type_code) AS storage_type_code,
          bool_or(is_bin) AS is_bin,
          bool_or(NOT is_bin) AS has_stock
        FROM (
          SELECT warehouse_code, bin_code, storage_type_code, true AS is_bin
          FROM storage_bins
          WHERE warehouse_code = ANY(${warehouseCodes}) AND deleted_at IS NULL
          UNION ALL
          SELECT warehouse_code, bin_code, NULL, false
          FROM physical_stock
          WHERE warehouse_code = ANY(${warehouseCodes}) AND deleted_at IS NULL AND quantity > 0
        ) AS bins_and_stock
        GROUP BY warehouse_code, bin_code
      ) AS bins
      WHERE is_bin
      GROUP BY 1, 2
      ORDER BY 1, 2`;
  }

  sumStock(warehouseCodes: readonly string[]): Promise<StockInStorageType[]> {
    return this.database.client.$queryRaw<StockInStorageType[]>`
      SELECT
        warehouse_code AS "warehouseCode",
        storage_type_code AS "storageTypeCode",
        unit,
        sum(quantity)::float8 AS quantity,
        (count(DISTINCT bin_code) FILTER (WHERE quantity > 0))::int AS "binCount",
        count(*)::int AS "recordCount"
      FROM physical_stock
      WHERE warehouse_code = ANY(${warehouseCodes}) AND deleted_at IS NULL
      GROUP BY 1, 2, 3
      ORDER BY 1, 2, 3`;
  }

  findTopProducts(warehouseCodes: readonly string[], perUnit: number): Promise<StockOfProduct[]> {
    return this.database.client.$queryRaw<StockOfProduct[]>`
      SELECT product_code AS "productCode", unit, quantity::float8, bin_count AS "binCount"
      FROM (
        SELECT
          product_code,
          unit,
          sum(quantity) AS quantity,
          -- Two warehouses can have a bin of the same name.
          (
            count(DISTINCT (warehouse_code, bin_code))
            FILTER (WHERE bin_code IS NOT NULL AND quantity > 0)
          )::int AS bin_count,
          row_number() OVER (PARTITION BY unit ORDER BY sum(quantity) DESC, product_code) AS place
        FROM physical_stock
        WHERE warehouse_code = ANY(${warehouseCodes}) AND deleted_at IS NULL
        GROUP BY product_code, unit
      ) AS products
      WHERE place <= ${perUnit}
      ORDER BY unit, place`;
  }

  sumDailyStock(
    warehouseCodes: readonly string[],
    { first, last }: { readonly first: string; readonly last: string },
  ): Promise<DailyQuantity[]> {
    return this.database.client.$queryRaw<DailyQuantity[]>`
      SELECT
        warehouse_code AS "warehouseCode",
        to_char(day, 'YYYY-MM-DD') AS date,
        unit,
        sum(quantity)::float8 AS quantity
      FROM stock_daily_totals
      WHERE warehouse_code = ANY(${warehouseCodes})
        AND day BETWEEN ${first}::date AND ${last}::date
      GROUP BY warehouse_code, day, unit`;
  }

  /** Looks up both ends in the index for each warehouse. Grouping would read a year of rows. */
  findHistorySpans(warehouseCodes: readonly string[]): Promise<HistorySpan[]> {
    return this.database.client.$queryRaw<HistorySpan[]>`
      SELECT
        warehouse_code AS "warehouseCode",
        to_char(first_day, 'YYYY-MM-DD') AS "firstDate",
        to_char(last_day, 'YYYY-MM-DD') AS "lastDate"
      FROM unnest(${warehouseCodes}::text[]) AS warehouse_code
      CROSS JOIN LATERAL (
        SELECT min(day) AS first_day, max(day) AS last_day
        FROM stock_daily_totals AS totals
        WHERE totals.warehouse_code = warehouse_code.warehouse_code
      ) AS span
      WHERE first_day IS NOT NULL`;
  }
}
