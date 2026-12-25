import type { Schemas } from '@ewm-pulse/contracts';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, type MockInstance, vi } from 'vitest';

import { errorResponse, successResponse } from '@/test/api-responses';
import { renderWithQuery } from '@/test/render-with-query';

import { SapStatusPanel } from './sap-status-panel';

const REACHABLE: Schemas['SapStatusDto'] = {
  adapter: 'mock',
  host: 'localhost:3110',
  reachable: true,
  latencyMs: 12,
  problem: null,
  problemCode: null,
  checkedAt: '2026-03-18T12:00:00.000Z',
};
const REFUSED: Schemas['SapStatusDto'] = {
  ...REACHABLE,
  adapter: 'sandbox',
  host: 'sandbox.api.sap.com',
  reachable: false,
  latencyMs: null,
  problem: 'SAP refused the credentials.',
  problemCode: 'SAP_ACCESS_DENIED',
};

let fetchMock: MockInstance<typeof fetch>;

const answerWith = (status: Schemas['SapStatusDto']) => () =>
  Promise.resolve(successResponse(status));

/** The value beside a label, as a screen reader pairs them. */
function valueOf(label: string): string | null | undefined {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;
}

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  vi.useRealTimers();
});

it('shows that it is checking until the first answer', () => {
  fetchMock.mockReturnValue(new Promise(() => undefined));
  renderWithQuery(<SapStatusPanel timeZone="Europe/Berlin" />);

  expect(screen.getByRole('status', { name: 'Checking the SAP connection' })).toBeInTheDocument();
});

it('shows which system answers, and how fast', async () => {
  fetchMock.mockImplementation(answerWith(REACHABLE));
  renderWithQuery(<SapStatusPanel timeZone="Europe/Berlin" />);

  expect(await screen.findByText('Reachable')).toBeInTheDocument();
  expect(valueOf('System')).toBe('Local mock');
  expect(valueOf('Host')).toBe('localhost:3110');
  expect(valueOf('Response time')).toBe('12 ms');
  expect(fetchMock).toHaveBeenCalledWith('/api/v1/sap/status', expect.anything());
});

it('says why SAP cannot be used', async () => {
  fetchMock.mockImplementation(answerWith(REFUSED));
  renderWithQuery(<SapStatusPanel timeZone="Europe/Berlin" />);

  expect(await screen.findByText('Not reachable')).toBeInTheDocument();
  expect(screen.getByText('SAP refused the credentials.')).toBeInTheDocument();
  expect(valueOf('System')).toBe('SAP sandbox');
  expect(valueOf('Response time')).toBe('–');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('notices a change without a reload', async () => {
  vi.useFakeTimers();
  fetchMock
    .mockImplementationOnce(answerWith(REACHABLE))
    .mockImplementation(
      answerWith({ ...REFUSED, problem: 'SAP is on holiday.', problemCode: 'SAP_NEW' }),
    );
  renderWithQuery(<SapStatusPanel timeZone="Europe/Berlin" />);
  await act(() => vi.advanceTimersByTimeAsync(1_000));
  expect(screen.getByText('Reachable')).toBeInTheDocument();

  await act(() => vi.advanceTimersByTimeAsync(30_000));

  expect(screen.getByText('SAP is on holiday.')).toBeInTheDocument();
});

it('shows a failure of our own API as an error, with a way to try again', async () => {
  fetchMock
    .mockResolvedValueOnce(
      errorResponse(500, { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side.' }),
    )
    .mockImplementation(answerWith(REACHABLE));
  renderWithQuery(<SapStatusPanel timeZone="Europe/Berlin" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not check the SAP connection');

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(await screen.findByText('Reachable')).toBeInTheDocument();
});
