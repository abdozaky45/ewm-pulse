import type { DailyQuantity, HistorySpan } from '../domain/stock-trend';

export interface BinCounts {
  readonly warehouseCode: string;
  readonly storageTypeCode: string;
  readonly totalBins: number;
  readonly occupiedBins: number;
}

export interface StockInStorageType {
  readonly warehouseCode: string;
  /** `null` for stock that is in no storage type, such as on a forklift. */
  readonly storageTypeCode: string | null;
  readonly unit: string;
  readonly quantity: number;
  readonly binCount: number;
  readonly recordCount: number;
}

export interface StockOfProduct {
  readonly productCode: string;
  readonly unit: string;
  readonly quantity: number;
  readonly binCount: number;
}

/** What the bins and the stock of some warehouses add up to. */
export abstract class StorageFigures {
  abstract countBins(warehouseCodes: readonly string[]): Promise<BinCounts[]>;
  abstract sumStock(warehouseCodes: readonly string[]): Promise<StockInStorageType[]>;
  /** The products with the largest quantity in each unit, the largest first. */
  abstract findTopProducts(
    warehouseCodes: readonly string[],
    perUnit: number,
  ): Promise<StockOfProduct[]>;
  /** From the daily totals. Both dates are part of it. */
  abstract sumDailyStock(
    warehouseCodes: readonly string[],
    dates: { readonly first: string; readonly last: string },
  ): Promise<DailyQuantity[]>;
  /** A warehouse without daily totals is not in the answer. */
  abstract findHistorySpans(warehouseCodes: readonly string[]): Promise<HistorySpan[]>;
}
