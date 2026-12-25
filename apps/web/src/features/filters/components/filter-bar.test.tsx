import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';

import { useTimeZone } from '@/features/sync';
import { addDays, todayIn } from '@/shared/lib/days';
import { failed, loaded, loading } from '@/test/queries';
import { renderWithQuery } from '@/test/render-with-query';

import { useWarehouses } from '../api/use-warehouses';
import { FilterBar } from './filter-bar';

vi.mock('../api/use-warehouses');
vi.mock('@/features/sync', () => ({ useTimeZone: vi.fn() }));

const warehouses = [{ warehouseCode: 'WH01' }, { warehouseCode: 'WH02' }];
const TODAY = todayIn('Asia/Kolkata');

function Address() {
  return <output>{useLocation().search}</output>;
}

function renderAt(search: string) {
  renderWithQuery(
    <MemoryRouter initialEntries={[`/stock${search}`]}>
      <FilterBar />
      <Address />
    </MemoryRouter>,
  );
}

const answer = (query: object) => {
  vi.mocked(useWarehouses).mockReturnValue(query as ReturnType<typeof useWarehouses>);
};
const address = () => screen.getByRole('status').textContent;
const select = () => screen.getByRole('combobox', { name: 'Warehouse' });
const options = () =>
  within(select())
    .getAllByRole('option')
    .map(({ textContent }) => textContent);
const openRange = () => userEvent.click(screen.getByRole('button', { name: /^Date range/ }));

beforeEach(() => {
  answer(loaded(warehouses));
  vi.mocked(useTimeZone).mockReturnValue('Asia/Kolkata');
});

it('puts the warehouse into the address, and takes it out again', async () => {
  renderAt('?bucket=hour');
  expect(select()).toHaveValue('');

  await userEvent.selectOptions(select(), 'WH02');
  expect(address()).toBe('?bucket=hour&warehouse=WH02');

  await userEvent.selectOptions(select(), 'All warehouses');
  expect(address()).toBe('?bucket=hour');
});

it('shows a warehouse from an old link, so that somebody can choose another one', () => {
  renderAt('?warehouse=GONE');

  expect(select()).toHaveValue('GONE');
  expect(options()).toEqual(['All warehouses', 'GONE (not found)', 'WH01', 'WH02']);
});

it('keeps the warehouse of the address while the list loads, or when it can’t', () => {
  answer(loading);
  renderAt('?warehouse=WH01');

  expect(select()).toHaveValue('WH01');
  expect(options()).toEqual(['All warehouses', 'WH01']);
});

it('says so when there is no list', () => {
  answer({ ...failed(), isError: true });
  renderAt('');

  expect(options()).toEqual(['All warehouses', 'The warehouses could not be loaded']);
});

it('changes the time with one click', async () => {
  renderAt('');
  await openRange();
  expect(screen.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await userEvent.click(screen.getByRole('button', { name: 'Last 30 days' }));

  expect(address()).toBe('?range=last30Days');
  expect(screen.getByRole('button', { name: 'Date range: Last 30 days' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument();
});

it('takes any two days, beginning with those that are shown', async () => {
  renderAt('');
  await openRange();
  const from = await screen.findByLabelText('First day');
  const to = screen.getByLabelText('Last day');

  expect(from).toHaveValue(addDays(TODAY, -6));
  expect(to).toHaveValue(TODAY);
  // Somebody somewhere else should know whose days these are.
  expect(screen.getByText('Days in Asia/Kolkata')).toBeInTheDocument();

  await userEvent.clear(from);
  await userEvent.type(from, '2026-03-01');
  await userEvent.clear(to);
  await userEvent.type(to, '2026-03-08');
  await userEvent.click(screen.getByRole('button', { name: 'Apply' }));

  expect(address()).toBe('?from=2026-03-01&to=2026-03-08');
});

it.each([
  ['2026-03-08', '2026-03-01', 'The first day must not be after the last one.'],
  ['2024-03-08', '2026-03-01', 'Choose at most 366 days.'],
  [addDays(TODAY, 1), addDays(TODAY, 2), 'The first day is in the future.'],
])('does not take %s until %s', async (first, last, problem) => {
  renderAt(`?range=today`);
  await openRange();
  const from = await screen.findByLabelText('First day');
  await userEvent.clear(from);
  await userEvent.type(from, first);
  await userEvent.clear(screen.getByLabelText('Last day'));
  await userEvent.type(screen.getByLabelText('Last day'), last);
  await userEvent.click(screen.getByRole('button', { name: 'Apply' }));

  expect(screen.getByRole('alert')).toHaveTextContent(problem);
  expect(address()).toBe('?range=today');
});
