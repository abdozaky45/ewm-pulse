/** The keys of a row that hold a number. `null` is a gap in the data. */
type NumberKey<Row> = {
  [Key in keyof Row]-?: Row[Key] extends number | null | undefined ? Key : never;
}[keyof Row] &
  string;

export type TextKey<Row> = {
  [Key in keyof Row]-?: Row[Key] extends string ? Key : never;
}[keyof Row] &
  string;

/** One line, or one bar per category. */
export interface ChartSeries<Row> {
  readonly key: NumberKey<Row>;
  readonly label: string;
  /**
   * Which `--chart-*` colour to use. By default the position in the list decides. Set it when series
   * come and go, for example with a filter, so that each keeps its colour. `none` is grey, for what has no name.
   */
  readonly color?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'none';
}

const COLOR_COUNT = 8;

/** For what is not finished yet. Mixed with the card instead of transparent, or the grid would shine through. */
export function lighter(color: string): string {
  return `color-mix(in oklab, ${color} 40%, var(--card))`;
}

/** The colour comes from the theme. After the eighth it stays grey, because repeating would mislead. */
export function seriesColor(series: Pick<ChartSeries<never>, 'color'>, index: number): string {
  const slot = series.color ?? index + 1;
  return slot === 'none' || slot > COLOR_COUNT
    ? 'var(--muted-foreground)'
    : `var(--chart-${String(slot)})`;
}

/** A column with numbers. The types allow no other key in a series. */
export function valueOf<Row>(row: Row, { key }: ChartSeries<Row>): number | null {
  return (row[key] as number | null | undefined) ?? null;
}

export function sumOf<Row>(row: Row, series: readonly ChartSeries<Row>[]): number {
  return series.reduce((sum, item) => sum + (valueOf(row, item) ?? 0), 0);
}
