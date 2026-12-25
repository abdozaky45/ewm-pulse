import {
  Bar,
  BarChart,
  type BarShapeProps,
  CartesianGrid,
  Rectangle,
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

const MAX_BAR_WIDTH = 24;
/** Rounded where the value ends, square where the bar starts. */
const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];
const GAP = 2;

interface BarChartCardProps<T extends FreshData, Row> extends CartesianChartProps<T, Row> {
  /** Puts the series on top of each other, for parts whose sum means something. */
  stacked?: boolean;
}

/** Values per category or time. Several series stand next to each other, or on top of each other. */
export function BarChartCard<T extends FreshData, Row extends object>({
  xKey,
  xLabel,
  series,
  formatX,
  formatXLong,
  hasTimeAxis,
  measure = AMOUNT,
  stacked = false,
  ...card
}: BarChartCardProps<T, Row>) {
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
          stacked,
        })
      }
    >
      {(rows, { timeZone }) => (
        <>
          <ChartLegend series={series} />
          <Plot>
            <BarChart
              responsive
              style={CHART_SIZE}
              margin={CHART_MARGIN}
              data={rows}
              barGap={GAP}
              aria-label={describeChart(
                { title: card.title, kind: stacked ? 'stackedBar' : 'bar' },
                rows,
                (row) => xTexts(timeZone).alone(String(row[xKey])),
              )}
            >
              <CartesianGrid {...gridProps} />
              <XAxis {...xAxisProps} dataKey={xKey} tickFormatter={xTexts(timeZone).short} />
              <YAxis {...yAxisFor(measure, maxOf(rows, series, { stacked }))} />
              <Tooltip
                isAnimationActive={false}
                cursor={{ fill: 'var(--muted)', stroke: 'none' }}
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    {...{ active, payload, label }}
                    formatLabel={xTexts(timeZone).alone}
                    formatValue={measure.format}
                    hasTotal={stacked}
                  />
                )}
              />
              {series.map((item, index) => (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.label}
                  fill={seriesColor(item, index)}
                  maxBarSize={MAX_BAR_WIDTH}
                  isAnimationActive={false}
                  {...(stacked
                    ? { stackId: 'all', shape: segmentShape(series.slice(index + 1)) }
                    : { radius: BAR_RADIUS })}
                />
              ))}
            </BarChart>
          </Plot>
          {hasTimeAxis && <AxisTitle>{xTexts(timeZone).title}</AxisTitle>}
        </>
      )}
    </ChartCard>
  );
}

/** A part of a stacked bar. Only the uppermost one has round corners, and the others leave a gap above them. */
function segmentShape<Row>(above: readonly ChartSeries<Row>[]) {
  return function Segment({ x, y, width, height, fill, payload }: BarShapeProps) {
    const isTop = above.every((item) => !valueOf(payload as Row, item));
    // A small part stays visible, even if that leaves no gap.
    const gap = isTop || height <= GAP ? 0 : GAP;
    return (
      <Rectangle
        {...{ x, width, fill }}
        y={y + gap}
        height={height - gap}
        radius={isTop ? BAR_RADIUS : 0}
      />
    );
  };
}
