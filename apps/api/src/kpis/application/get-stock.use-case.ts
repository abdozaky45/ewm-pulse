import { Injectable } from '@nestjs/common';

import { AppConfig } from '../../shared/config/app-config';
import { daysBetween, localTimeOf } from '../../shared/time/local-time';
import { sumOfQuantities } from '../domain/quantities';
import { type StockHistory, type TrendPoint, trendOf } from '../domain/stock-trend';
import type { TimeRange } from '../domain/time-range';
import {
  StorageFigures,
  type StockInStorageType,
  type StockOfProduct,
} from '../ports/storage-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery, type KpiScope } from './kpi-answers';

export interface StockQuery extends KpiQuery {
  /** How many products to list for each unit. */
  readonly top: number;
}

export type ProductStock = Omit<StockOfProduct, 'unit'>;
export type StorageTypeStock = Omit<StockInStorageType, 'unit' | 'recordCount'>;

/** Everything about the stock in one unit. Quantities with different units can't be added up. */
export interface StockInUnit {
  readonly unit: string;
  readonly quantity: number;
  readonly topProducts: readonly ProductStock[];
  readonly byStorageType: readonly StorageTypeStock[];
  readonly trend: readonly TrendPoint[];
}

export interface Stock {
  readonly range: TimeRange;
  /** The unit with the most records first. */
  readonly units: readonly StockInUnit[];
}

/** What do we have, where is it, and is it getting more or less? */
@Injectable()
export class GetStockUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly storage: StorageFigures,
    private readonly config: AppConfig,
  ) {}

  execute({ top, ...query }: StockQuery): Promise<KpiAnswer<Stock>> {
    return this.answers.answer(
      {
        name: 'stock',
        entities: ['physicalStock'],
        defaultPreset: 'last30Days',
        options: { top },
      },
      query,
      async (scope) => {
        const [current, products, history] = await Promise.all([
          this.storage.sumStock(scope.warehouseCodes),
          this.storage.findTopProducts(scope.warehouseCodes, top),
          this.readHistory(scope),
        ]);
        return {
          range: scope.range,
          units: unitsOf(current, history).map((unit) => {
            const ofUnit = current.filter((row) => row.unit === unit);
            return {
              unit,
              quantity: sumOfQuantities(ofUnit),
              topProducts: products
                .filter((product) => product.unit === unit)
                .map(({ productCode, quantity, binCount }) => ({
                  productCode,
                  quantity,
                  binCount,
                })),
              byStorageType: ofUnit.map(
                ({ warehouseCode, storageTypeCode, quantity, binCount }) => ({
                  warehouseCode,
                  storageTypeCode,
                  quantity,
                  binCount,
                }),
              ),
              trend: trendOf(unit, { ...history, current }),
            };
          }),
        };
      },
    );
  }

  /** In the days in which the totals were made, whatever time zone is asked for. */
  private async readHistory({
    warehouseCodes,
    range,
    now,
  }: KpiScope): Promise<Omit<StockHistory, 'current'>> {
    const { timeZone } = this.config;
    const dates = daysBetween(range.from, range.to, timeZone).map(({ date }) => date);
    const [first, last] = [dates[0], dates.at(-1)];
    const [daily, spans] =
      first === undefined || last === undefined
        ? [[], []]
        : await Promise.all([
            this.storage.sumDailyStock(warehouseCodes, { first, last }),
            this.storage.findHistorySpans(warehouseCodes),
          ]);
    return { dates, today: localTimeOf(now, timeZone).date, daily, spans };
  }
}

/** Also those that there is nothing left of, because they still have a past. */
function unitsOf(
  current: readonly StockInStorageType[],
  { daily }: Pick<StockHistory, 'daily'>,
): string[] {
  const records = new Map<string, number>(daily.map(({ unit }) => [unit, 0]));
  for (const { unit, recordCount } of current) {
    records.set(unit, (records.get(unit) ?? 0) + recordCount);
  }
  return [...records]
    .toSorted(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .map(([unit]) => unit);
}
