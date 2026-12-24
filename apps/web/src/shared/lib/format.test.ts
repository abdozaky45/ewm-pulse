import { expect, it } from 'vitest';

import { formatChange, formatCompact, formatNumber, formatTick, formatTime } from './format';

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
});
