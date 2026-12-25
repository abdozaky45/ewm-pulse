import type { Schemas } from '@ewm-pulse/contracts';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { errorResponse, successResponse } from '@/test/api-responses';
import { renderWithQuery } from '@/test/render-with-query';

import { SyncStatusPanel } from './sync-status-panel';

type EntityStatus = Schemas['EntitySyncStatusDto'];

const TASKS: EntityStatus = {
  entity: 'warehouseTasks',
  health: 'upToDate',
  isRunning: false,
  lastSuccessAt: '2026-03-18T11:57:00.000Z',
  lastAttemptAt: '2026-03-18T11:57:00.000Z',
  lagSeconds: 180,
  intervalSeconds: 120,
  recordCount: 12_940,
  failures: [],
};
const BINS: EntityStatus = {
  ...TASKS,
  entity: 'storageBins',
  health: 'failed',
  isRunning: true,
  failures: [
    { warehouseCode: 'WH02', error: 'SAP cannot be reached.', errorCode: 'SAP_UNREACHABLE' },
  ],
};
const STOCK: EntityStatus = {
  ...TASKS,
  entity: 'physicalStock',
  health: 'neverSynced',
  lastSuccessAt: null,
  lastAttemptAt: null,
  lagSeconds: null,
  recordCount: 0,
};

let fetchMock: MockInstance<typeof fetch>;

/** Answers the status with this, and a trigger with what the test says. */
function answer(
  status: Partial<Schemas['SyncStatusDto']>,
  trigger: () => Response = () => successResponse({ queued: ['storageBins'], alreadyQueued: [] }),
) {
  fetchMock.mockImplementation((_, init) =>
    Promise.resolve(
      init?.method === 'POST'
        ? trigger()
        : successResponse({
            isEnabled: true,
            isManualTriggerEnabled: true,
            timeZone: 'Europe/Berlin',
            entities: [TASKS, BINS, STOCK],
            ...status,
          }),
    ),
  );
}

const row = (name: string) => within(screen.getByRole('row', { name: new RegExp(`^${name}`) }));

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch');
});

it('shows for each kind of data how recent it is and how much there is', async () => {
  answer({});
  renderWithQuery(<SyncStatusPanel />);

  expect(await screen.findByRole('table', { name: 'Sync status' })).toBeInTheDocument();
  const tasks = row('Warehouse tasks');
  expect(tasks.getByText('Up to date')).toBeInTheDocument();
  expect(tasks.getByText('3 minutes ago')).toBeInTheDocument();
  // On the clocks of the warehouses.
  expect(tasks.getByText('Mar 18, 12:57:00')).toBeInTheDocument();
  expect(tasks.getByText('2 min')).toBeInTheDocument();
  expect(tasks.getByText('12,940')).toBeInTheDocument();
  expect(row('Physical stock').getByText('Not synced yet')).toBeInTheDocument();
});

it('names the warehouse that failed, and says that the next try is running', async () => {
  answer({});
  renderWithQuery(<SyncStatusPanel />);

  expect(await screen.findByText('WH02: SAP cannot be reached.')).toBeInTheDocument();
  expect(row('Storage bins').getByText('Failed')).toBeInTheDocument();
  expect(row('Storage bins').getByText('Running')).toBeInTheDocument();
});

it('starts a sync of everything and then asks for the status again', async () => {
  answer({});
  renderWithQuery(<SyncStatusPanel />);
  await screen.findByRole('table');
  fetchMock.mockClear();

  await userEvent.click(screen.getByRole('button', { name: 'Sync now' }));

  expect(await screen.findByText('Started')).toBeInTheDocument();
  expect(fetchMock).toHaveBeenNthCalledWith(
    1,
    '/api/v1/sync/trigger',
    expect.objectContaining({ method: 'POST', body: '{"mode":"delta"}' }),
  );
  expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/v1/sync/status', expect.anything());
});

it('says so when the same sync was started before', async () => {
  answer({}, () => successResponse({ queued: [], alreadyQueued: ['storageBins'] }));
  renderWithQuery(<SyncStatusPanel />);

  await userEvent.click(await screen.findByRole('button', { name: 'Sync now' }));

  expect(await screen.findByText('Already on its way')).toBeInTheDocument();
});

it('has no button where a sync cannot be started by hand', async () => {
  answer({ isEnabled: false, isManualTriggerEnabled: false });
  renderWithQuery(<SyncStatusPanel />);

  expect(await screen.findByText(/background sync is switched off/)).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('shows an error where the table would be, with a way to try again', async () => {
  fetchMock.mockResolvedValueOnce(
    errorResponse(500, { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side.' }),
  );
  renderWithQuery(<SyncStatusPanel />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the sync status');
  answer({});

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(await screen.findByRole('table')).toBeInTheDocument();
});
