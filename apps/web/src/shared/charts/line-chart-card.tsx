import {
  CartesianGrid,
  type DotItemDotProps,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { FreshData } from '@/shared/ui/freshness';

import { ChartCard } from './chart-card';
import {
  type CartesianChartProps,
  CHART_MARGIN,
  CHART_SIZE,
  columnsOf,
  describeChart,
  gridProps,
  maxOf,
  xAxisProps,
  yAxisFor,
} from './chart-frame';
import { ChartLegend } from './chart-legend';
import { AMOUNT } from './chart-measure';
import { type ChartSeries, seriesColor, valueOf } from './chart-series';
import { ChartTooltip } from './chart-tooltip';

/** Values over time. A `null` value leaves a gap in its line. */
export function LineChartCard<T extends FreshData, Row extends object>({
  xKey,
  xLabel,
  series,
  formatX = String,
  formatXLong = formatX,
  measure = AMOUNT,
  ...card
}: CartesianChartProps<T, Row>) {
  return (
    <ChartCard
      {...card}
      columns={({ timeZone }) =>
        columnsOf({
          xKey,
          xLabel,
          formatX: (value) => formatXLong(value, timeZone),
          series,
          measure,
        })
      }
    >
      {(rows, { timeZone }) => (
        <>
          <ChartLegend series={series} />
          <LineChart
            responsive
            style={CHART_SIZE}
            margin={CHART_MARGIN}
            data={rows}
            aria-label={describeChart({ title: card.title, kind: 'line chart' }, rows, (row) =>
              formatXLong(String(row[xKey]), timeZone),
            )}
          >
            <CartesianGrid {...gridProps} />
            <XAxis
              {...xAxisProps}
              dataKey={xKey}
              tickFormatter={(value: string) => formatX(value, timeZone)}
            />
            <YAxis {...yAxisFor(measure, maxOf(rows, series))} />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: 'var(--chart-axis)' }}
              content={({ active, payload, label }) => (
                <ChartTooltip
                  {...{ active, payload, label }}
                  formatLabel={(value) => formatXLong(value, timeZone)}
                  formatValue={measure.format}
                />
              )}
            />
            {series.map((item, index) => (
              <Line
                key={item.key}
                dataKey={item.key}
                name={item.label}
                stroke={seriesColor(item, index)}
                strokeWidth={2}
                dot={lonelyDot(rows, item)}
                activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </>
      )}
    </ChartCard>
  );
}

/** A line needs two points, so a value between two gaps would be invisible without a dot. */
function lonelyDot<Row>(rows: readonly Row[], series: ChartSeries<Row>) {
  const hasValue = (row: Row | undefined) => row !== undefined && valueOf(row, series) !== null;

  return function LonelyDot({ index, cx, cy, stroke, key }: DotItemDotProps) {
    const isLonely =
      hasValue(rows[index]) && !hasValue(rows[index - 1]) && !hasValue(rows[index + 1]);
    return isLonely ? <circle key={key} cx={cx} cy={cy} r={4} fill={stroke} /> : <g key={key} />;
  };
}
