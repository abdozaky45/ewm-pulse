import { afterEach, expect, it, vi } from 'vitest';

import { addDays, countDays, isDay, todayIn } from './days';

afterEach(() => {
  vi.useRealTimers();
});

it('knows which days exist', () => {
  expect(['2026-03-01', '2028-02-29'].filter(isDay)).toHaveLength(2);
  expect(['2026-02-30', '2026-13-01', '2026-3-1', '01.03.2026', ''].filter(isDay)).toEqual([]);
});

it('counts over the end of a month, and over a change of the clocks', () => {
  expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  expect(countDays('2026-03-01', '2026-03-01')).toBe(1);
  expect(countDays('2026-03-23', '2026-04-05')).toBe(14);
});

it('knows that today is not the same day everywhere', () => {
  vi.useFakeTimers({ now: new Date('2026-03-01T23:30:00Z') });

  expect(todayIn('UTC')).toBe('2026-03-01');
  expect(todayIn('Europe/Berlin')).toBe('2026-03-02');
});
