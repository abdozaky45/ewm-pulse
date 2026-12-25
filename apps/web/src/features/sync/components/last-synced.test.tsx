import type { Schemas } from '@ewm-pulse/contracts';
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { errorResponse, successResponse } from '@/test/api-responses';
import { renderWithQuery } from '@/test/render-with-query';

import { LastSynced } from './last-synced';

let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch');
});

function renderWith(...entities: Pick<Schemas['EntitySyncStatusDto'], 'health' | 'lagSeconds'>[]) {
  fetchMock.mockResolvedValue(successResponse({ isEnabled: true, entities }));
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
  renderWith({ health: 'upToDate', lagSeconds: 1_500 }, { health: 'upToDate', lagSeconds: 130 });

  expect(await screen.findByRole('link', { name: 'Synced 2 min ago' })).toHaveAttribute(
    'href',
    '/sync?warehouse=WH01',
  );
});

it('warns when a part of the data has problems', async () => {
  renderWith({ health: 'failed', lagSeconds: 1_500 }, { health: 'upToDate', lagSeconds: 130 });

  expect(
    await screen.findByRole('link', { name: 'Synced 2 min ago, with problems' }),
  ).toBeInTheDocument();
});

it('says that there is no data yet', async () => {
  renderWith({ health: 'neverSynced', lagSeconds: null });

  expect(await screen.findByRole('link', { name: 'Not synced yet' })).toBeInTheDocument();
});

it('does not show an old time when the API is down', async () => {
  fetchMock.mockResolvedValue(errorResponse(503, { code: 'UNAVAILABLE', message: 'Down.' }));
  render();

  expect(await screen.findByRole('link', { name: 'No sync status' })).toBeInTheDocument();
});
