import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { ApiError } from '@/shared/api/api-error';

import { ChartCard, type ChartCardProps } from './chart-card';

const onRetry = vi.fn();
const drawChart = vi.fn((rows: readonly number[]) => <p>{rows.length} rows drawn</p>);

function renderCard(props: Pick<ChartCardProps<number>, 'data' | 'error' | 'emptyMessage'>) {
  render(
    <ChartCard title="Tasks per day" onRetry={onRetry} {...props}>
      {drawChart}
    </ChartCard>,
  );
}

it('always shows its title, and a placeholder until the data arrives', () => {
  renderCard({ data: undefined });

  expect(screen.getByRole('heading', { name: 'Tasks per day' })).toBeInTheDocument();
  expect(screen.getByRole('status', { name: 'Loading Tasks per day' })).toBeInTheDocument();
});

it('draws the chart from its rows', () => {
  renderCard({ data: [1, 2, 3] });

  expect(screen.getByText('3 rows drawn')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('says so when there are no rows, instead of drawing an empty chart', () => {
  drawChart.mockClear();
  renderCard({ data: [], emptyMessage: 'No tasks this week.' });

  expect(screen.getByText('No tasks this week.')).toBeInTheDocument();
  expect(drawChart).not.toHaveBeenCalled();
});

it('shows an error with its request ID and a retry, even when older rows are there', async () => {
  const error = new ApiError('It failed.', { code: 'X', status: 500, requestId: 'request-1' });
  renderCard({ data: [1], error });

  expect(screen.getByRole('alert')).toHaveTextContent('It failed.');
  expect(screen.getByText('request-1')).toBeInTheDocument();
  expect(screen.queryByText('1 rows drawn')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
