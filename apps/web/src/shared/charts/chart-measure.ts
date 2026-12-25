import { formatNumber, formatPreciseDuration, formatTick } from '../lib/format';

/** What the numbers of a chart are, and so how to write them. */
export interface Measure {
  /** For the tooltip and the table. */
  readonly format: (value: number) => string;
  /** For the axis, where space is tight. */
  readonly formatTick: (value: number) => string;
  /** For numbers whose round values are not those of the decimal system. */
  readonly ticks?: (max: number) => number[];
}

export const AMOUNT: Measure = { format: formatNumber, formatTick };

/** For an axis that shows small differences between large numbers. In short form, its ticks would all be the same. */
export const EXACT_AMOUNT: Measure = { format: formatNumber, formatTick: formatNumber };

const [SECOND, MINUTE, HOUR, DAY] = [1, 60, 3_600, 86_400];

/** From the clock and the calendar: nobody thinks in steps of 2,500 seconds. */
const STEPS = [
  ...[1, 2, 5, 10, 15, 30].map((count) => count * SECOND),
  ...[1, 2, 5, 10, 15, 30].map((count) => count * MINUTE),
  ...[1, 2, 3, 6, 12].map((count) => count * HOUR),
  ...[1, 2, 5, 10, 20, 50, 100].map((count) => count * DAY),
];
const MAX_STEPS = 5;

/** In seconds, as the API sends them. */
export const DURATION: Measure = {
  format: (seconds) => formatPreciseDuration(seconds * 1_000),
  formatTick: (seconds) => (seconds === 0 ? '0' : formatPreciseDuration(seconds * 1_000)),
  ticks: (max) => {
    const step = STEPS.find((size) => max <= size * MAX_STEPS) ?? 100 * DAY;
    return Array.from(
      { length: Math.max(1, Math.ceil(max / step)) + 1 },
      (_, index) => index * step,
    );
  },
};
