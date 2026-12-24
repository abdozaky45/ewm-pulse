import type { ChartCardProps } from './chart-card';
import type { ChartSeries, TextKey } from './chart-series';

/** What a chart with an x-axis takes, whatever it draws. */
export interface CartesianChartProps<Row> extends ChartCardProps<Row> {
  /** The column with the categories or dates. */
  xKey: TextKey<Row>;
  series: readonly ChartSeries<Row>[];
  /** Turns a value of `xKey` into text, for the axis and the tooltip. */
  formatX?: (value: string) => string;
  /** For the tooltip. The axis always uses the short form. */
  formatValue?: (value: number) => string;
}

export const CHART_SIZE = { width: '100%', height: 256 };
export const CHART_MARGIN = { top: 8, right: 8, bottom: 0, left: 0 };

const tick = { fill: 'var(--muted-foreground)', fontSize: 12 };

/** Horizontal lines only, and quiet ones: the data matters more. */
export const gridProps = { vertical: false, stroke: 'var(--chart-grid)' };
export const xAxisProps = {
  tick,
  tickLine: false,
  tickMargin: 8,
  minTickGap: 24,
  axisLine: { stroke: 'var(--chart-axis)' },
};
export const yAxisProps = { tick, tickLine: false, axisLine: false, width: 'auto' } as const;
