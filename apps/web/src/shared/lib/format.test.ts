import { expect, it } from 'vitest';

import {
  formatAgo,
  formatChange,
  formatCompact,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatTick,
  formatTime,
} from './format';

it('writes numbers in full, or short from ten thousand on', () => {
  expect(formatNumber(12_940)).toBe('12,940');
  expect(formatCompact(9_999)).toBe('9,999');
  expect(formatCompact(12_940)).toBe('12.9K');
  expect(formatCompact(-12_940)).toBe('-12.9K');
});

it('writes every tick of an axis in the same form', () => {
  expect([0, 3_500, 7_000, 10_500].map(formatTick)).toEqual(['0', '3.5K', '7K', '10.5K']);
});

it('gives a change its sign, except when there is none', () => {
  expect(formatChange(0.042)).toBe('+4.2%');
  expect(formatChange(-0.5)).toBe('-50%');
  expect(formatChange(0)).toBe('0%');
});

it('writes the time on a 24-hour clock', () => {
  expect(formatTime(new Date(2026, 0, 5, 0, 5, 9))).toBe('00:05:09');
  expect(formatTime(new Date(2026, 0, 5, 20, 41, 5))).toBe('20:41:05');
  expect(formatDateTime(new Date(2026, 0, 5, 0, 5, 9))).toBe('Jan 5, 00:05:09');
});

it('writes a duration with the unit that fits', () => {
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;

  expect([0, 999, 1_000, 3_240].map(formatDuration)).toEqual(['0 ms', '999 ms', '1 s', '3.2 s']);
  expect([MINUTE, HOUR - 1, HOUR].map(formatDuration)).toEqual(['1 min', '59 min', '1 h']);
  expect([47 * HOUR, 48 * HOUR].map(formatDuration)).toEqual(['47 h', '2 d']);
});

it('says how long ago something was', () => {
  expect([0, 9_999, 10_900, 180_000].map(formatAgo)).toEqual([
    'just now',
    'just now',
    '10 s ago',
    '3 min ago',
  ]);
});
