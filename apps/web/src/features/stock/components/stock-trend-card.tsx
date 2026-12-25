import type { Schemas } from '@ewm-pulse/contracts';

import { describeRange, type Filters } from '@/features/filters';
import { EXACT_AMOUNT } from '@/shared/charts/chart-measure';
import { LineChartCard } from '@/shared/charts/line-chart-card';
import { t } from '@/shared/i18n';
import { CALENDAR, formatDay, formatWeekday } from '@/shared/lib/format';

import { useStock } from '../api/use-stock';
import { stockIn } from '../lib/stock-unit';

interface StockTrendCardProps extends Filters {
  unit: string | null;
}

/** Whether the stock gets more or less. */
export function StockTrendCard({ unit, ...filters }: StockTrendCardProps) {
  const stock = useStock(filters);
  const period = describeRange(filters.range);
  const shownUnit = stock.data && stockIn(stock.data, unit)?.unit;

  return (
    <LineChartCard
      title={t('stockTrend.title')}
      description={
        shownUnit
          ? t('stockTrend.descriptionInUnit', { unit: shownUnit, period })
          : t('stockTrend.description', { period })
      }
      emptyMessage={t('stockTrend.empty', { period })}
      query={stock}
      rows={(data) => rowsOf(data, unit)}
      xKey="date"
      xLabel={t('chart.day')}
      hasTimeAxis
      // Days without a time, which must not move with the time zone.
      formatX={(date) => formatDay(date, CALENDAR)}
      formatXLong={(date) => formatWeekday(date, CALENDAR)}
      series={[{ key: 'quantity', label: t('stockTrend.stock') }]}
      measure={EXACT_AMOUNT}
      isZoomed
    />
  );
}

function rowsOf(data: Schemas['StockDto'], unit: string | null) {
  const trend = stockIn(data, unit)?.trend ?? [];
  return trend.some(({ quantity }) => quantity !== null) ? trend : [];
}
