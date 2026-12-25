import { isolate, t } from '@/shared/i18n';
import type { FreshData } from '@/shared/ui/freshness';

import { withZone } from '../lib/format';
import type { ChartCardProps } from './chart-card';
import type { Measure } from './chart-measure';
import { type ChartSeries, sumOf, type TextKey, valueOf } from './chart-series';
import type { ChartColumn } from './chart-table';

/** Turns a value of the x-axis into text. The time zone is that of the answer. */
export type FormatX = (value: string, timeZone: string) => string;

interface XAxisTexts {
  /** What is on the x-axis, such as "Day". */
  xLabel: string;
  formatX?: FormatX;
  /** For the tooltip and the table, which have more space than the axis. */
  formatXLong?: FormatX;
  /** Whether there are days or hours on it, so that the chart has to say whose. */
  hasTimeAxis?: boolean;
  /** The day or hour that goes on, whose number still grows, and how to call it, such as "Today so far". */
  unfinished?: { x: string; label: string } | undefined;
}

/** What a chart with an x-axis takes, whatever it draws. */
export interface CartesianChartProps<T extends FreshData, Row>
  extends ChartCardProps<T, Row>, XAxisTexts {
  /** The column with the categories or times. For a time, the moment itself: a label can happen twice. */
  xKey: TextKey<Row>;
  series: readonly ChartSeries<Row>[];
  measure?: Measure;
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
  minTickGap: 16,
  // Every second or every third one, never some of them at random.
  interval: 'equidistantPreserveStart',
  axisLine: { stroke: 'var(--chart-axis)' },
} as const;
const yAxisProps = {
  tick,
  tickLine: false,
  axisLine: false,
  width: 'auto',
  allowDecimals: false,
} as const;

/** Everything that a chart writes about its x-axis. A time zone is named once in the title, or with a lonely time. */
export function xTextsOf(
  { xLabel, formatX = String, formatXLong = formatX, hasTimeAxis = false, unfinished }: XAxisTexts,
  timeZone: string,
) {
  const alone = (text: string) => (hasTimeAxis ? withZone(text, timeZone) : text);
  const withNote = (text: string, value: string) =>
    value === unfinished?.x ? `${text} · ${unfinished.label}` : text;
  return {
    title: alone(xLabel),
    /** For the axis. */
    short: (value: string) => isolate(formatX(value, timeZone)),
    /** For the table, under the title. */
    long: (value: string) => withNote(formatXLong(value, timeZone), value),
    /** For the tooltip, and for whoever only hears the chart. */
    alone: (value: string) => withNote(alone(formatXLong(value, timeZone)), value),
  };
}

/** The y-axis for numbers up to `max`. */
export function yAxisFor({ formatTick, ticks }: Measure, max: number) {
  const values = ticks?.(max);
  return {
    ...yAxisProps,
    tickFormatter: (value: number) => isolate(formatTick(value)),
    ...(values && { ticks: values, domain: [0, values.at(-1) ?? 0] as [number, number] }),
  };
}

export function maxOf<Row>(
  rows: readonly Row[],
  series: readonly ChartSeries<Row>[],
  { stacked = false } = {},
): number {
  const highest = (row: Row) =>
    stacked ? sumOf(row, series) : Math.max(...series.map((item) => valueOf(row, item) ?? 0));
  return Math.max(0, ...rows.map(highest));
}

interface TableOptions<Row> {
  readonly xKey: TextKey<Row>;
  readonly xLabel: string;
  readonly formatX: (value: string) => string;
  readonly series: readonly ChartSeries<Row>[];
  readonly measure: Measure;
  readonly stacked?: boolean;
}

/** The table of a chart: one row per position on the x-axis, one column per series. */
export function columnsOf<Row>({
  xKey,
  xLabel,
  formatX,
  series,
  measure,
  stacked = false,
}: TableOptions<Row>): ChartColumn<Row>[] {
  return [
    { label: xLabel, value: (row) => formatX(String(row[xKey])) },
    ...series.map((item) => ({
      label: item.label,
      value: (row: Row) => {
        const value = valueOf(row, item);
        return value === null ? '–' : measure.format(value);
      },
    })),
    ...(stacked && series.length > 1
      ? [{ label: t('chart.total'), value: (row: Row) => measure.format(sumOf(row, series)) }]
      : []),
  ];
}

/** What a screen reader says about a chart, before its user goes through it with the arrow keys. */
export function describeChart<Row>(
  { title, kind }: { title: string; kind: 'bar' | 'stackedBar' | 'line' },
  rows: readonly Row[],
  labelOf: (row: Row) => string,
): string {
  const [first, last] = [rows[0], rows.at(-1)];
  if (first === undefined || last === undefined) {
    return title;
  }
  const chart = { title, kind: t(`chart.${kind}`) };
  return rows.length === 1
    ? t('chart.describedOne', { ...chart, position: labelOf(first) })
    : t('chart.described', {
        ...chart,
        count: rows.length,
        first: labelOf(first),
        last: labelOf(last),
      });
}
