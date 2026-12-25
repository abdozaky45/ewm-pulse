import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { failed, FRESH, loaded, loading, type QueryStub } from '@/test/queries';

import { DataCard } from './data-card';
import type { FreshData } from './freshness';

interface Count extends FreshData {
  readonly count: number;
}

const drawContent = vi.fn(({ count }: Count) => <p>{count} tasks</p>);

function renderCard(query: QueryStub<Count>) {
  drawContent.mockClear();
  render(
    <DataCard
      title="Open tasks"
      query={query}
      isEmpty={({ count }) => count === 0}
      emptyMessage="Nothing is open right now."
    >
      {drawContent}
    </DataCard>,
  );
}

it('always shows its title, and a placeholder until the data arrives', () => {
  renderCard(loading);

  expect(screen.getByRole('heading', { name: 'Open tasks' })).toBeInTheDocument();
  expect(screen.getByRole('status', { name: 'Loading Open tasks' })).toBeInTheDocument();
  expect(screen.queryByText(/^As of/)).not.toBeInTheDocument();
});

it('shows its content, and how recent it is on the clocks of the warehouses', () => {
  renderCard(loaded({ ...FRESH, count: 3 }));

  expect(screen.getByText('3 tasks')).toBeInTheDocument();
  expect(screen.getByText('As of Mar 18, 12:58 Europe/Berlin')).toHaveAttribute(
    'title',
    'Mar 18, 12:58:00 Europe/Berlin',
  );
  expect(screen.queryByText('Stale')).not.toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('warns when the data is stale, but still shows it', () => {
  renderCard(loaded({ ...FRESH, stale: true, count: 3 }));

  expect(screen.getByText('Stale')).toBeInTheDocument();
  expect(screen.getByText('3 tasks')).toBeInTheDocument();
});

it.each([0, 3])(
  'shows nothing before the first sync is complete, with %i tasks so far',
  (count) => {
    renderCard(loaded({ ...FRESH, asOf: null, stale: true, count }));

    expect(
      screen.getByText('Not all of the data for this has been synced yet.'),
    ).toBeInTheDocument();
    expect(drawContent).not.toHaveBeenCalled();

    expect(screen.getByText('Not synced yet')).toBeInTheDocument();
    expect(screen.getByText('Stale')).toBeInTheDocument();
  },
);

it('explains why there is nothing, instead of showing empty content', () => {
  renderCard(loaded({ ...FRESH, count: 0 }));

  expect(screen.getByText('Nothing is open right now.')).toBeInTheDocument();
  expect(drawContent).not.toHaveBeenCalled();
});

it('keeps the content of the filters before while the new one loads', () => {
  renderCard(loaded({ ...FRESH, count: 3 }, true));

  expect(screen.getByText('3 tasks').parentElement).toHaveAttribute('aria-busy', 'true');
});

it('shows an error with its request ID and a retry, even when there is older data', async () => {
  const refetch = vi.fn(() => Promise.resolve());
  renderCard({ ...failed(refetch), data: { ...FRESH, count: 3 } });

  expect(screen.getByRole('alert')).toHaveTextContent('Could not load “Open tasks”');
  expect(screen.getByText('request-1')).toBeInTheDocument();
  expect(screen.queryByText('3 tasks')).not.toBeInTheDocument();
  expect(screen.queryByText(/^As of/)).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(refetch).toHaveBeenCalledTimes(1);
});
