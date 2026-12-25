import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';

import type { FreshData } from '@/shared/ui/freshness';
import { failed, FRESH, loaded, loading } from '@/test/queries';

import { formatPercent } from '../lib/format';
import { KpiTile } from './kpi-tile';

interface Answer extends FreshData {
  readonly count: number | null;
}

const answer = (count: number | null) => loaded<Answer>({ ...FRESH, count });

function renderTile(props: Partial<ComponentProps<typeof KpiTile<Answer>>>) {
  render(
    <MemoryRouter>
      <KpiTile label="Open tasks" query={answer(3)} value={({ count }) => count} {...props} />
    </MemoryRouter>,
  );
}

it('shows the label, the value in short form, and how recent it is', () => {
  renderTile({ query: answer(12_940) });

  expect(screen.getByRole('heading', { name: 'Open tasks' })).toBeInTheDocument();
  expect(screen.getByText('12.9K')).toBeInTheDocument();
  expect(screen.getByText('As of Mar 18, 12:58 Europe/Berlin')).toBeInTheDocument();
});

it('shows zero as a value, and nothing as a dash', () => {
  renderTile({ query: answer(0) });
  expect(screen.getByText('0')).toBeInTheDocument();

  renderTile({ query: answer(null), format: formatPercent });
  expect(screen.getByText('–')).toBeInTheDocument();
});

it('warns when the data is stale', () => {
  renderTile({ query: loaded<Answer>({ ...FRESH, count: 3, stale: true }) });

  expect(screen.getByText('3')).toBeInTheDocument();
  expect(screen.getByText('Stale')).toBeInTheDocument();
});

it.each([
  { change: 4.2, goodWhen: 'up', text: '+4.2%', color: 'text-good-text' },
  { change: 4.2, goodWhen: 'down', text: '+4.2%', color: 'text-critical-text' },
  { change: -10, goodWhen: 'down', text: '-10%', color: 'text-good-text' },
  { change: -10, goodWhen: 'up', text: '-10%', color: 'text-critical-text' },
] as const)('colours $text by whether $goodWhen is good', ({ change, goodWhen, text, color }) => {
  renderTile({ trend: () => ({ change, goodWhen, period: 'vs yesterday' }) });

  expect(screen.getByText(text)).toHaveClass(color);
  expect(screen.getByText('vs yesterday')).toBeInTheDocument();
});

it('leaves an unchanged value neutral', () => {
  renderTile({ trend: () => ({ change: 0, goodWhen: 'up', period: 'vs yesterday' }) });

  expect(screen.getByText('0%')).not.toHaveClass('text-good-text');
  expect(screen.getByText('0%')).not.toHaveClass('text-critical-text');
});

it('says nothing about a number before the first sync is complete', () => {
  renderTile({
    query: loaded({ ...FRESH, asOf: null, stale: true, count: 0 }),
    note: () => ({ text: 'None is overdue' }),
    trend: () => ({ change: -100, goodWhen: 'down', period: 'vs yesterday' }),
  });

  expect(screen.getByText('–')).toBeInTheDocument();
  expect(screen.getByText('Not synced yet')).toBeInTheDocument();
  expect(screen.queryByText('None is overdue')).not.toBeInTheDocument();
  expect(screen.queryByText(/vs yesterday/)).not.toBeInTheDocument();
});

it('has no arrow when there is nothing to compare with', () => {
  renderTile({ trend: () => ({ change: null, goodWhen: 'up', period: 'vs yesterday' }) });

  expect(screen.getByText('Nothing to compare with')).toBeInTheDocument();
});

it('marks a note that somebody should act on', () => {
  renderTile({ note: () => ({ text: '2 overdue', isWarning: true }) });

  expect(screen.getByText('2 overdue')).toHaveClass('text-critical-text');
});

it('leads to the page that says more', () => {
  renderTile({ to: '/warehouse-tasks?warehouse=WH01' });

  expect(screen.getByRole('link', { name: 'Open tasks' })).toHaveAttribute(
    'href',
    '/warehouse-tasks?warehouse=WH01',
  );
});

it('shows a placeholder until the value arrives', () => {
  renderTile({ query: loading });

  expect(screen.getByRole('status', { name: 'Loading Open tasks' })).toBeInTheDocument();
});

it('shows an error with a retry, which is not a click on the link', async () => {
  const refetch = vi.fn(() => Promise.resolve());
  renderTile({ query: failed(refetch), to: '/deliveries' });

  expect(screen.getByRole('alert')).toHaveTextContent('Could not load this number');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(refetch).toHaveBeenCalledTimes(1);
});
