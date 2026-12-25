import { describe, expect, it } from 'vitest';

import { describeChart, maxOf, yAxisFor } from './chart-frame';
import { AMOUNT, DURATION } from './chart-measure';

describe('an axis of durations', () => {
  const ticks = (max: number) => {
    const { ticks: values = [] } = yAxisFor(DURATION, max);
    return values.map(DURATION.formatTick);
  };

  it('has steps that a clock has', () => {
    expect(ticks(7_039)).toEqual(['0', '30 min', '1 h', '1 h 30 min', '2 h']);
    expect(ticks(300)).toEqual(['0', '1 min', '2 min', '3 min', '4 min', '5 min']);
    expect(ticks(4 * 86_400)).toEqual(['0', '1 d', '2 d', '3 d', '4 d']);
  });

  it('is never without a height', () => {
    expect(ticks(0)).toEqual(['0', '1 s']);
  });

  it('ends above the highest value, however high', () => {
    const { ticks: values = [] } = yAxisFor(DURATION, 900 * 86_400);

    expect(values.at(-1)).toBe(900 * 86_400);
  });
});

it('leaves the axis of other numbers to the chart', () => {
  expect(yAxisFor(AMOUNT, 100)).not.toHaveProperty('ticks');
});

it('finds the highest value of all bars, or of the whole stack', () => {
  const rows = [
    { a: 3, b: 4 },
    { a: 5, b: null },
  ];
  const series = [
    { key: 'a', label: 'A' },
    { key: 'b', label: 'B' },
  ] as const;

  expect(maxOf(rows, series)).toBe(5);
  expect(maxOf(rows, series, { stacked: true })).toBe(7);
  expect(maxOf(rows.slice(0, 0), series)).toBe(0);
});

it('describes a chart in words', () => {
  const describeRows = (rows: string[]) =>
    describeChart({ title: 'Tasks', kind: 'bar chart' }, rows, (row) => row);

  expect(describeRows(['Mar 1', 'Mar 2', 'Mar 3'])).toBe(
    'Tasks: bar chart with 3 positions, from Mar 1 to Mar 3.',
  );
  expect(describeRows(['Mar 1'])).toBe('Tasks: bar chart for Mar 1.');
});
