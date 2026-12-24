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
   * come and go, for example with a filter, so that each keeps its colour.
   */
  readonly color?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
}

const COLOR_COUNT = 8;

/** The colour comes from the theme. After the eighth it stays grey, because repeating would mislead. */
export function seriesColor(series: Pick<ChartSeries<never>, 'color'>, index: number): string {
  const slot = series.color ?? index + 1;
  return slot <= COLOR_COUNT ? `var(--chart-${String(slot)})` : 'var(--muted-foreground)';
}
