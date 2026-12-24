import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ChartLegend } from './chart-legend';
import { type ChartSeries, seriesColor } from './chart-series';

interface Row {
  created: number;
  confirmed: number;
}

const created: ChartSeries<Row> = { key: 'created', label: 'Created' };
const confirmed: ChartSeries<Row> = { key: 'confirmed', label: 'Confirmed' };

it('names the series when there are several', () => {
  render(<ChartLegend series={[created, confirmed]} />);

  const items = screen.getAllByRole('listitem').map((item) => item.textContent);
  expect(items).toEqual(['Created', 'Confirmed']);
});

it('is left out for a single series', () => {
  render(<ChartLegend series={[created]} />);

  expect(screen.queryByRole('list')).not.toBeInTheDocument();
});

it('takes colours from the theme by position, unless the series has its own', () => {
  expect(seriesColor({}, 0)).toBe('var(--chart-1)');
  expect(seriesColor({ color: 5 }, 0)).toBe('var(--chart-5)');
});

it('does not repeat a colour after the eighth', () => {
  expect(seriesColor({}, 7)).toBe('var(--chart-8)');
  expect(seriesColor({}, 8)).toBe('var(--muted-foreground)');
});
