import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import type { FreshData } from '@/shared/ui/freshness';
import { failed, FRESH, loaded, loading, type QueryStub } from '@/test/queries';

import { BarChartCard } from './bar-chart-card';
import { ChartCard } from './chart-card';
import { DURATION } from './chart-measure';
import { LineChartCard } from './line-chart-card';
import { RankedBarsCard } from './ranked-bars-card';

interface Row {
  readonly day: string;
  readonly putaway: number;
  readonly picking: number | null;
}
interface Answer extends FreshData {
  readonly days: readonly Row[];
}

const ANSWER: Answer = {
  ...FRESH,
  days: [
    { day: '2026-03-17', putaway: 1_200, picking: 34 },
    { day: '2026-03-18', putaway: 7, picking: null },
  ],
};
const SERIES = [
  { key: 'putaway', label: 'Putaway' },
  { key: 'picking', label: 'Picking' },
] as const;
const common = {
  title: 'Tasks per day',
  rows: ({ days }: Answer) => days,
  xKey: 'day',
  xLabel: 'Day',
  series: SERIES,
} as const;

const viewAsTable = () => userEvent.click(screen.getByRole('button', { name: 'View as table' }));
const cells = () =>
  screen
    .getAllByRole<HTMLTableRowElement>('row')
    .map((row) => Array.from(row.cells, ({ textContent }) => textContent));

it('draws the chart from its rows', () => {
  render(
    <ChartCard title="Tasks" query={loaded(ANSWER)} rows={({ days }) => days} columns={() => []}>
      {(rows) => <p>{rows.length} rows drawn</p>}
    </ChartCard>,
  );

  expect(screen.getByText('2 rows drawn')).toBeInTheDocument();
});

it.each<[string, QueryStub<Answer>]>([
  ['while it loads', loading],
  ['after an error', failed()],
  ['without rows', loaded({ ...ANSWER, days: [] })],
])('has no table %s', (_, query) => {
  render(<LineChartCard {...common} query={query} emptyMessage="No tasks." />);

  expect(screen.queryByRole('button', { name: 'View as table' })).not.toBeInTheDocument();
});

it('shows its numbers as a table, and goes back to the chart', async () => {
  render(<LineChartCard {...common} query={loaded(ANSWER)} />);
  await viewAsTable();

  expect(screen.getByRole('table', { name: 'Tasks per day' })).toBeInTheDocument();
  expect(cells()).toEqual([
    ['Day', 'Putaway', 'Picking'],
    ['2026-03-17', '1,200', '34'],
    ['2026-03-18', '7', '–'],
  ]);

  await userEvent.click(screen.getByRole('button', { name: 'View as chart' }));
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

it('adds up what is stacked', async () => {
  render(<BarChartCard {...common} stacked query={loaded(ANSWER)} />);
  await viewAsTable();

  expect(cells()).toEqual([
    ['Day', 'Putaway', 'Picking', 'Total'],
    ['2026-03-17', '1,200', '34', '1,234'],
    ['2026-03-18', '7', '–', '7'],
  ]);
});

it('writes the numbers as what they are, and the times in the time zone of the answer', async () => {
  render(
    <BarChartCard
      {...common}
      query={loaded(ANSWER)}
      measure={DURATION}
      formatX={(day, timeZone) => `${day} in ${timeZone}`}
    />,
  );
  await viewAsTable();

  expect(cells()[1]).toEqual(['2026-03-17 in Europe/Berlin', '20 min', '34 s']);
});

it('names bars that need more space than an axis has', async () => {
  const bars = [
    { key: 'a', label: 'WH01 · 0010', percent: 87.5, detail: '7 of 8 bins' },
    { key: 'b', label: 'WH01 · 0020', percent: null, detail: 'No bins' },
  ];
  render(
    <RankedBarsCard
      title="How full"
      query={loaded(FRESH as FreshData)}
      rows={() => bars}
      columns={[
        { label: 'Storage type', value: ({ label }) => label },
        { label: 'Bins', value: ({ detail }) => detail },
      ]}
    />,
  );

  expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    'WH01 · 001087.5%7 of 8 bins',
    'WH01 · 0020–No bins',
  ]);
  await viewAsTable();
  expect(cells()[1]).toEqual(['WH01 · 0010', '7 of 8 bins']);
});
