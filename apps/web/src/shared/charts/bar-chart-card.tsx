import {
  Bar,
  BarChart,
  type BarShapeProps,
  CartesianGrid,
  Rectangle,
  Tooltip,
  XAxis,
  type XAxisTickContentProps,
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
import { type ChartSeries, lighter, seriesColor, valueOf } from './chart-series';
import { ChartTooltip } from './chart-tooltip';
import { GroupLabel } from './group-label';
import { Plot } from './plot';

const MAX_BAR_WIDTH = 24;
/** Rounded where the value ends, square where the bar starts. */
const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];
const GAP = 2;
/** A day without a name is clear from its neighbours. A group isn't, so all of them have one. */
const GROUP_AXIS = {
  interval: 0,
  height: 44,
  tick: (props: XAxisTickContentProps) => <GroupLabel {...props} />,
} as const;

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
  unfinished,
  measure = AMOUNT,
  stacked = false,
  ...card
}: BarChartCardProps<T, Row>) {
  const xTexts = (timeZone: string) =>
    xTextsOf({ xLabel, formatX, formatXLong, hasTimeAxis, unfinished }, timeZone);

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
          <ChartLegend series={series} lighterLabel={unfinished?.label} />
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
              <XAxis
                {...xAxisProps}
                {...(!hasTimeAxis && GROUP_AXIS)}
                dataKey={xKey}
                tickFormatter={xTexts(timeZone).short}
              />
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
                  {...(stacked && { stackId: 'all' })}
                  shape={barShape({
                    above: stacked ? series.slice(index + 1) : [],
                    isLighter: (row) => unfinished !== undefined && row[xKey] === unfinished.x,
                  })}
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

interface BarOptions<Row> {
  /** The series on top of this one. */
  above: readonly ChartSeries<Row>[];
  isLighter: (row: Row) => boolean;
}

/** A bar, or a part of a stacked one. Only the uppermost part has round corners, and the others leave a gap above. */
function barShape<Row>({ above, isLighter }: BarOptions<Row>) {
  return function BarOrPart({ x, y, width, height, fill, payload }: BarShapeProps) {
    const row = payload as Row;
    const isTop = above.every((item) => !valueOf(row, item));
    // A small part stays visible, even if that leaves no gap.
    const gap = isTop || height <= GAP ? 0 : GAP;
    return (
      <Rectangle
        {...{ x, width }}
        fill={isLighter(row) && fill ? lighter(fill) : fill}
        y={y + gap}
        height={height - gap}
        radius={isTop ? BAR_RADIUS : 0}
      />
    );
  };
}
