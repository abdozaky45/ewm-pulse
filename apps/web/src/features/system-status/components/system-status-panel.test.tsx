import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { errorResponse, successResponse } from '@/test/api-responses';
import { renderWithQuery } from '@/test/render-with-query';

import { SystemStatusPanel } from './system-status-panel';

let fetchMock: MockInstance<typeof fetch>;

const healthy = () => Promise.resolve(successResponse({ database: 'up', redis: 'up' }));
const redisDown = () =>
  Promise.resolve(
    errorResponse(503, {
      code: 'NOT_READY',
      message: 'Not ready to serve requests.',
      details: [{ path: 'redis', code: 'down', message: 'redis is not reachable' }],
    }),
  );

function dependency(name: string): HTMLElement {
  const item = screen.getAllByRole('listitem').find((row) => within(row).queryByText(name));
  if (!item) {
    throw new Error(`${name} is not listed`);
  }
  return item;
}

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  vi.useRealTimers();
});

it('shows that it is checking until the first answer', () => {
  fetchMock.mockReturnValue(new Promise(() => undefined));
  renderWithQuery(<SystemStatusPanel timeZone="UTC" />);

  expect(screen.getByRole('status', { name: 'Checking the system status' })).toBeInTheDocument();
});

it('shows a healthy system', async () => {
  fetchMock.mockImplementation(healthy);
  renderWithQuery(<SystemStatusPanel timeZone="UTC" />);

  expect(await screen.findByText('Healthy')).toBeInTheDocument();
  expect(dependency('PostgreSQL')).toHaveTextContent('Up');
  expect(dependency('Redis')).toHaveTextContent('Up');
  expect(fetchMock).toHaveBeenCalledWith('/health/ready', expect.anything());
});

it('treats "not ready" as an answer and names what is down', async () => {
  fetchMock.mockImplementation(redisDown);
  renderWithQuery(<SystemStatusPanel timeZone="UTC" />);

  expect(await screen.findByText('Degraded')).toBeInTheDocument();
  expect(dependency('PostgreSQL')).toHaveTextContent('Up');
  expect(dependency('Redis')).toHaveTextContent('Down');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('notices a change without a reload', async () => {
  vi.useFakeTimers();
  fetchMock.mockImplementationOnce(healthy).mockImplementation(redisDown);
  renderWithQuery(<SystemStatusPanel timeZone="UTC" />);
  await act(() => vi.advanceTimersByTimeAsync(1_000));
  expect(screen.getByText('Healthy')).toBeInTheDocument();

  await act(() => vi.advanceTimersByTimeAsync(10_000));

  expect(screen.getByText('Degraded')).toBeInTheDocument();
});

it('shows an unreachable API as an error and recovers with "Try again"', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockImplementation(healthy);
  renderWithQuery(<SystemStatusPanel timeZone="UTC" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('The server cannot be reached');

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(await screen.findByText('Healthy')).toBeInTheDocument();
});
