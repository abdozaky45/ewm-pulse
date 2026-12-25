import { useQuery } from '@tanstack/react-query';
import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { renderWithQuery } from '@/test/render-with-query';

import { LIVE_DATA } from './live-data';

const load = vi.fn((name: string) => Promise.resolve(name));

function Data({ name }: { name: string }) {
  const { data } = useQuery({
    ...LIVE_DATA,
    queryKey: ['test', name],
    queryFn: () => load(name),
    staleTime: 30_000,
  });
  return <p>{data}</p>;
}

let visibility: DocumentVisibilityState;

function setVisibility(state: DocumentVisibilityState) {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(async () => {
  vi.useFakeTimers();
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  load.mockClear();
  renderWithQuery(<Data name="all" />);
  await wait(0);
});

afterEach(() => {
  vi.useRealTimers();
});

it('asks again every minute', async () => {
  expect(load).toHaveBeenCalledTimes(1);

  await wait(60_000);
  expect(load).toHaveBeenCalledTimes(2);
  await wait(60_000);
  expect(load).toHaveBeenCalledTimes(3);
});

it('asks nothing in a hidden tab, and asks at once when it is looked at again', async () => {
  act(() => {
    setVisibility('hidden');
  });
  await wait(10 * 60_000);
  expect(load).toHaveBeenCalledTimes(1);

  act(() => {
    setVisibility('visible');
  });
  await wait(0);
  expect(load).toHaveBeenCalledTimes(2);
});

it('asks again when somebody comes back, although the data is only seconds old', async () => {
  await wait(5_000);
  act(() => {
    setVisibility('hidden');
    setVisibility('visible');
  });
  await wait(0);

  expect(load).toHaveBeenCalledTimes(2);
  expect(screen.getByText('all')).toBeInTheDocument();
});
