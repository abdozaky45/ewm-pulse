import type { Schemas } from '@ewm-pulse/contracts';

import { describeRange, type Filters } from '@/features/filters';
import { EXACT_AMOUNT } from '@/shared/charts/chart-measure';
import { LineChartCard } from '@/shared/charts/line-chart-card';
import { CALENDAR, formatDay, formatWeekday } from '@/shared/lib/format';

import { useStock } from '../api/use-stock';
import { stockIn } from '../lib/stock-unit';

interface StockTrendCardProps extends Filters {
  unit: string | null;
}

/** Whether the stock gets more or less. */
export function StockTrendCard({ unit, ...filters }: StockTrendCardProps) {
  const stock = useStock(filters);
  const shownUnit = stock.data && stockIn(stock.data, unit)?.unit;

  return (
    <LineChartCard
      title="Total stock over time"
      description={`${shownUnit ? `In ${shownUnit}, at` : 'At'} the end of each day ${describeRange(filters.range)}. The axis does not begin at zero.`}
      emptyMessage={`We don’t know the stock ${describeRange(filters.range)}. The history begins with the first sync.`}
      query={stock}
      rows={(data) => rowsOf(data, unit)}
      xKey="date"
      xLabel="Day"
      hasTimeAxis
      // Days without a time, which must not move with the time zone.
      formatX={(date) => formatDay(date, CALENDAR)}
      formatXLong={(date) => formatWeekday(date, CALENDAR)}
      series={[{ key: 'quantity', label: 'Stock' }]}
      measure={EXACT_AMOUNT}
      isZoomed
    />
  );
}

function rowsOf(data: Schemas['StockDto'], unit: string | null) {
  const trend = stockIn(data, unit)?.trend ?? [];
  return trend.some(({ quantity }) => quantity !== null) ? trend : [];
}
