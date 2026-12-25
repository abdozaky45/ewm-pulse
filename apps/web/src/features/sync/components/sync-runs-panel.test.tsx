import type { Schemas } from '@ewm-pulse/contracts';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { errorResponse, paginatedResponse } from '@/test/api-responses';
import { renderWithQuery } from '@/test/render-with-query';

import { SyncRunsPanel } from './sync-runs-panel';

const RUN: Schemas['SyncRunDto'] = {
  id: '019b0000-0000-7000-8000-000000000001',
  adapter: 'mock',
  entity: 'warehouseTasks',
  mode: 'delta',
  warehouseCode: 'WH01',
  status: 'succeeded',
  startedAt: '2026-03-18T12:00:00.000Z',
  finishedAt: '2026-03-18T12:00:01.240Z',
  durationMs: 1_240,
  error: null,
  errorCode: null,
  counts: { fetched: 1_290, stored: 17, skipped: 1_273, deleted: 0 },
};
const FAILED: Schemas['SyncRunDto'] = {
  ...RUN,
  id: '019b0000-0000-7000-8000-000000000002',
  entity: 'warehouses',
  mode: 'full',
  warehouseCode: null,
  status: 'failed',
  error: 'SAP cannot be reached.',
  errorCode: 'SAP_UNREACHABLE',
};

let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      Promise.resolve(
        paginatedResponse([RUN, FAILED], { page: 1, pageSize: 20, totalItems: 45, totalPages: 3 }),
      ),
    );
});

const lastUrl = () => fetchMock.mock.lastCall?.[0];
const cellsOf = (row: HTMLElement | undefined) =>
  row &&
  within(row)
    .getAllByRole('cell')
    .map(({ textContent }) => textContent);

it('shows what each run did', async () => {
  renderWithQuery(<SyncRunsPanel timeZone="Europe/Berlin" />);

  await screen.findByRole('table', { name: 'Sync runs' });
  const [, first, second] = screen.getAllByRole('row');
  expect(cellsOf(first)).toEqual([
    'Mar 18, 13:00:00',
    'Warehouse tasks',
    'WH01',
    'Changes',
    'Succeeded',
    '1,290',
    '17',
    '1,273',
    '0',
    '1.2 s',
  ]);
  expect(cellsOf(second)?.slice(1, 5)).toEqual([
    'Warehouses',
    '–',
    'Full',
    'FailedSAP cannot be reached.',
  ]);
});

it('has no numbers yet for a run that is not over', async () => {
  fetchMock.mockImplementation(() =>
    Promise.resolve(
      paginatedResponse(
        [
          {
            ...RUN,
            status: 'running',
            durationMs: null,
            counts: { fetched: 0, stored: 0, skipped: 0, deleted: 0 },
          },
        ],
        { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
      ),
    ),
  );
  renderWithQuery(<SyncRunsPanel timeZone="Europe/Berlin" />);

  await screen.findByRole('table');
  expect(cellsOf(screen.getAllByRole('row')[1])?.slice(4)).toEqual([
    'Running',
    ...Array.from({ length: 5 }, () => '–'),
  ]);
});

it('goes through the pages', async () => {
  renderWithQuery(<SyncRunsPanel timeZone="Europe/Berlin" />);
  expect(await screen.findByText('Page 1 of 3 · 45 runs')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();

  await userEvent.click(screen.getByRole('button', { name: 'Next' }));

  expect(lastUrl()).toBe('/api/v1/sync/runs?page=2&pageSize=20');
});

it('filters, and then starts again at the first page', async () => {
  renderWithQuery(<SyncRunsPanel timeZone="Europe/Berlin" />);
  await userEvent.click(await screen.findByRole('button', { name: 'Next' }));

  await userEvent.selectOptions(screen.getByLabelText('Data'), 'Storage bins');
  await userEvent.selectOptions(screen.getByLabelText('Result'), 'Failed');
  expect(lastUrl()).toBe('/api/v1/sync/runs?page=1&pageSize=20&entity=storageBins&status=failed');

  await userEvent.selectOptions(screen.getByLabelText('Data'), 'All');
  expect(lastUrl()).toBe('/api/v1/sync/runs?page=1&pageSize=20&status=failed');
});

it('keeps the filters when there is nothing to show', async () => {
  fetchMock.mockImplementation(() =>
    Promise.resolve(paginatedResponse([], { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 })),
  );
  renderWithQuery(<SyncRunsPanel timeZone="Europe/Berlin" />);

  expect(await screen.findByText('There are no such runs.')).toBeInTheDocument();
  expect(screen.getByLabelText('Data')).toBeInTheDocument();
});

it('shows an error where the table would be', async () => {
  fetchMock.mockResolvedValue(
    errorResponse(500, { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side.' }),
  );
  renderWithQuery(<SyncRunsPanel timeZone="Europe/Berlin" />);

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the runs');
});
