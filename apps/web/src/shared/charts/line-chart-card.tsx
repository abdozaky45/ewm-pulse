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

import { AxisTitle } from './axis-title';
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
  xTextsOf,
  yAxisFor,
} from './chart-frame';
import { ChartLegend } from './chart-legend';
import { AMOUNT } from './chart-measure';
import { type ChartSeries, seriesColor, valueOf } from './chart-series';
import { ChartTooltip } from './chart-tooltip';
import { Plot } from './plot';

/** Room for half a label. Otherwise the first and the last one don't fit, and most others are left out with them. */
const X_PADDING = { left: 20, right: 20 };

interface LineChartCardProps<T extends FreshData, Row> extends CartesianChartProps<T, Row> {
  /**
   * Lets the axis begin near the lowest value, for a total whose small changes matter. The description has to say so,
   * because the changes look larger than they are.
   */
  isZoomed?: boolean;
}

/** Values over time. A `null` value leaves a gap in its line. */
export function LineChartCard<T extends FreshData, Row extends object>({
  xKey,
  xLabel,
  series,
  formatX,
  formatXLong,
  hasTimeAxis,
  measure = AMOUNT,
  isZoomed = false,
  ...card
}: LineChartCardProps<T, Row>) {
  const xTexts = (timeZone: string) =>
    xTextsOf({ xLabel, formatX, formatXLong, hasTimeAxis }, timeZone);

  return (
    <ChartCard
      {...card}
      columns={({ timeZone }) =>
        columnsOf({
          xKey,
          xLabel: xTexts(timeZone).title,
          formatX: xTexts(timeZone).long,
          series,
          measure,
        })
      }
    >
      {(rows, { timeZone }) => (
        <>
          <ChartLegend series={series} />
          <Plot>
            <LineChart
              responsive
              style={CHART_SIZE}
              margin={CHART_MARGIN}
              data={rows}
              aria-label={describeChart({ title: card.title, kind: 'line' }, rows, (row) =>
                xTexts(timeZone).alone(String(row[xKey])),
              )}
            >
              <CartesianGrid {...gridProps} />
              <XAxis
                {...xAxisProps}
                dataKey={xKey}
                padding={X_PADDING}
                tickFormatter={xTexts(timeZone).short}
              />
              <YAxis
                {...yAxisFor(measure, maxOf(rows, series))}
                {...(isZoomed && { domain: ['auto', 'auto'] })}
              />
              <Tooltip
                isAnimationActive={false}
                cursor={{ stroke: 'var(--chart-axis)' }}
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    {...{ active, payload, label }}
                    formatLabel={xTexts(timeZone).alone}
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
          </Plot>
          {hasTimeAxis && <AxisTitle>{xTexts(timeZone).title}</AxisTitle>}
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
