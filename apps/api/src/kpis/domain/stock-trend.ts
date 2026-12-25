import { sumOfQuantities } from './quantities';

/** The stock of one warehouse in one unit. */
export interface UnitQuantity {
  readonly warehouseCode: string;
  readonly unit: string;
  readonly quantity: number;
}

export interface DailyQuantity extends UnitQuantity {
  /** Such as `2026-03-18`. */
  readonly date: string;
}

/** From which to which day we have totals of a warehouse, also outside of the range. */
export interface HistorySpan {
  readonly warehouseCode: string;
  readonly firstDate: string;
  readonly lastDate: string;
}

export interface TrendPoint {
  readonly date: string;
  /** `null` when we don't know it. */
  readonly quantity: number | null;
  /** `false` for today, whose stock is still changing. */
  readonly isFinal: boolean;
}

export interface StockHistory {
  /** The days to show, in order. */
  readonly dates: readonly string[];
  readonly today: string;
  /** At the end of each day. */
  readonly daily: readonly DailyQuantity[];
  readonly spans: readonly HistorySpan[];
  readonly current: readonly UnitQuantity[];
}

/**
 * The stock of all warehouses together, for each day.
 *
 * A day without the stock of one warehouse has no sum: it would drop by all that this warehouse has, and look as if
 * the goods were gone. The exception is a warehouse that has had no stock since then, because there it is true.
 */
export function trendOf(
  unit: string,
  { dates, today, daily, spans, current }: StockHistory,
): TrendPoint[] {
  const known = new Set(daily.map(({ warehouseCode, date }) => `${warehouseCode} ${date}`));
  const hasStockNow = new Set(current.map(({ warehouseCode }) => warehouseCode));
  const hasGap = (date: string) =>
    spans.some(
      ({ warehouseCode, firstDate, lastDate }) =>
        date > firstDate &&
        (date < lastDate || hasStockNow.has(warehouseCode)) &&
        !known.has(`${warehouseCode} ${date}`),
    );
  const hasBegun = (date: string) => spans.some(({ firstDate }) => date >= firstDate);

  return dates.map((date) => {
    if (date === today) {
      return { date, quantity: sumOf(current, unit), isFinal: false };
    }
    const ofDay = daily.filter((row) => row.date === date);
    const quantity = hasBegun(date) && !hasGap(date) ? sumOf(ofDay, unit) : null;
    return { date, quantity, isFinal: true };
  });
}

function sumOf(rows: readonly UnitQuantity[], unit: string): number {
  return sumOfQuantities(rows.filter((row) => row.unit === unit));
}
