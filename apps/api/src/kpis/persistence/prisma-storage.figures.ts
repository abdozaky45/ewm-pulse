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
   * Asks the stock and not `storage_bins.is_empty`, which can be a day old. Not with a join: right after the first
   * sync, PostgreSQL has no statistics yet, and would compare every bin with every stock record.
   */
  countBins(warehouseCodes: readonly string[]): Promise<BinCounts[]> {
    return this.database.client.$queryRaw<BinCounts[]>`
      SELECT
        warehouse_code AS "warehouseCode",
        storage_type_code AS "storageTypeCode",
        count(*)::int AS "totalBins",
        (count(*) FILTER (WHERE (warehouse_code, bin_code) IN (
          SELECT warehouse_code, bin_code
          FROM physical_stock
          WHERE warehouse_code = ANY(${warehouseCodes})
            AND bin_code IS NOT NULL
            AND deleted_at IS NULL
            AND quantity > 0
        )))::int AS "occupiedBins"
      FROM storage_bins
      WHERE warehouse_code = ANY(${warehouseCodes}) AND deleted_at IS NULL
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
