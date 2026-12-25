import type { Schemas } from '@ewm-pulse/contracts';
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { errorResponse, successResponse } from '@/test/api-responses';
import { renderWithQuery } from '@/test/render-with-query';

import { LastSynced } from './last-synced';

const RECENT = {
  health: 'upToDate',
  lagSeconds: 130,
  lastSuccessAt: '2026-03-18T11:57:50.000Z',
} as const;
const OLDER = {
  health: 'upToDate',
  lagSeconds: 1_500,
  lastSuccessAt: '2026-03-18T11:35:00.000Z',
} as const;

let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch');
});

function renderWith(
  ...entities: Pick<Schemas['EntitySyncStatusDto'], 'health' | 'lagSeconds' | 'lastSuccessAt'>[]
) {
  fetchMock.mockResolvedValue(
    successResponse({ isEnabled: true, timeZone: 'Europe/Berlin', entities }),
  );
  render();
}

function render() {
  renderWithQuery(
    <MemoryRouter>
      <LastSynced search="?warehouse=WH01" />
    </MemoryRouter>,
  );
}

it('shows the most recent sync and leads to the Sync page', async () => {
  renderWith(OLDER, RECENT);

  const link = await screen.findByRole('link', { name: 'Synced 2 minutes ago' });
  expect(link).toHaveAttribute('href', '/sync?warehouse=WH01');
  expect(link).toHaveAttribute('title', 'Mar 18, 12:57:50 Europe/Berlin');
});

it('says once for the whole page what its times are in', async () => {
  renderWith(RECENT);

  expect(await screen.findByText('All times in Europe/Berlin')).toBeInTheDocument();
});

it('warns when a part of the data has problems', async () => {
  renderWith({ ...OLDER, health: 'failed' }, RECENT);

  expect(
    await screen.findByRole('link', { name: 'Synced 2 minutes ago, with problems' }),
  ).toBeInTheDocument();
});

it('says that there is no data yet', async () => {
  renderWith({ health: 'neverSynced', lagSeconds: null, lastSuccessAt: null });

  expect(await screen.findByRole('link', { name: 'Not synced yet' })).toBeInTheDocument();
});

it('does not show an old time when the API is down', async () => {
  fetchMock.mockResolvedValue(errorResponse(503, { code: 'UNAVAILABLE', message: 'Down.' }));
  render();

  expect(await screen.findByRole('link', { name: 'No sync status' })).toBeInTheDocument();
  // Unless the API says otherwise.
  expect(screen.getByText('All times in UTC')).toBeInTheDocument();
});
