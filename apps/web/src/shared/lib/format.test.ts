import { beforeEach, describe, expect, it } from 'vitest';

import { switchToArabic } from '@/test/arabic';

import {
  CALENDAR,
  formatAgo,
  formatChange,
  formatCompact,
  formatDateTime,
  formatDateTimeCell,
  formatDateTimeTick,
  formatDateTimeWithSeconds,
  formatDay,
  formatDays,
  formatDuration,
  formatGroup,
  formatNumber,
  formatPercent,
  formatPreciseDuration,
  formatTick,
  formatTimeTick,
  formatTimeWithSeconds,
  formatWeekday,
  withZone,
} from './format';

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('numbers', () => {
  it('are written in full, or short from ten thousand on', () => {
    expect(formatNumber(12_940)).toBe('12,940');
    expect(formatCompact(9_999)).toBe('9,999');
    expect(formatCompact(12_940)).toBe('12.9K');
    expect(formatCompact(-12_940)).toBe('-12.9K');
  });

  it('have the same form on every tick of an axis', () => {
    expect([0, 3_500, 7_000, 10_500].map(formatTick)).toEqual(['0', '3.5K', '7K', '10.5K']);
  });

  it('are percent when they come as percent', () => {
    expect([0, 59.6, 100].map(formatPercent)).toEqual(['0%', '59.6%', '100%']);
  });

  it('have a sign when they are a change, except when nothing has changed', () => {
    expect([4.2, -50, 0, 1_250].map(formatChange)).toEqual(['+4.2%', '-50%', '0%', '+1,250%']);
  });
});

describe('durations', () => {
  it('have the unit that fits', () => {
    expect([0, 999, 1_000, 3_240].map(formatDuration)).toEqual(['0 ms', '999 ms', '1 s', '3.2 s']);
    expect([MINUTE, HOUR - 1, HOUR].map(formatDuration)).toEqual(['1 min', '59 min', '1 h']);
    expect([47 * HOUR, 48 * HOUR].map(formatDuration)).toEqual(['47 h', '2 d']);
  });

  it('have two units when they are precise', () => {
    expect([0, 45 * SECOND, 12.5 * MINUTE].map(formatPreciseDuration)).toEqual([
      '0 s',
      '45 s',
      '12 min 30 s',
    ]);
    expect([7_039 * SECOND, 3 * HOUR, 26 * HOUR].map(formatPreciseDuration)).toEqual([
      '1 h 57 min',
      '3 h',
      '1 d 2 h',
    ]);
  });

  it('never have 60 of something', () => {
    const almost = [59.6 * SECOND, HOUR - 1, 2 * HOUR - 1, DAY - 1];

    expect(almost.map(formatPreciseDuration)).toEqual(['1 min', '1 h', '2 h', '1 d']);
  });

  it('can be put into groups', () => {
    expect(formatGroup(0, 1, 'hours')).toBe('Under 1 h');
    expect(formatGroup(1, 4, 'hours')).toBe('1–4 h');
    expect(formatGroup(0, 1, 'days')).toBe('Under 1 day');
    expect(formatGroup(3, 7, 'days')).toBe('3–7 days');
    expect(formatGroup(7, null, 'days')).toBe('7 days or more');
  });

  it('say how long ago something was', () => {
    expect([0, 9_999, 10_900, 180_000].map(formatAgo)).toEqual([
      'just now',
      'just now',
      '10 seconds ago',
      '3 minutes ago',
    ]);
    expect([HOUR, 47 * HOUR, 50 * HOUR].map(formatAgo)).toEqual([
      '1 hour ago',
      '47 hours ago',
      '2 days ago',
    ]);
  });
});

describe('times', () => {
  const lateOnSunday = '2026-01-04T23:05:09.000Z';

  it('are shown on the 24-hour clock of the time zone, which they name', () => {
    expect(formatDateTime(lateOnSunday, 'UTC')).toBe('Jan 4, 23:05 UTC');
    expect(formatDateTime(lateOnSunday, 'Europe/Berlin')).toBe('Jan 5, 00:05 Europe/Berlin');
    expect(formatDateTimeWithSeconds(lateOnSunday, 'Etc/UTC')).toBe('Jan 4, 23:05:09 UTC');
    expect(formatTimeWithSeconds(new Date(lateOnSunday), 'Asia/Kolkata')).toBe(
      '04:35:09 Asia/Kolkata',
    );
  });

  it('leave the zone to the title of their axis or column', () => {
    expect(withZone('Hour', 'UTC')).toBe('Hour (UTC)');
    expect(withZone('Day', 'Europe/Berlin')).toBe('Day (Europe/Berlin)');

    expect(formatTimeTick(lateOnSunday, 'UTC')).toBe('23:05');
    expect(formatDateTimeTick(lateOnSunday, 'Europe/Berlin')).toBe('Jan 5, 00:05');
    expect(formatDateTimeCell(lateOnSunday, 'UTC')).toBe('Jan 4, 23:05:09');
  });

  it('belong to the day that it was there', () => {
    expect(formatDay(lateOnSunday, 'UTC')).toBe('Jan 4');
    expect(formatWeekday(lateOnSunday, 'Europe/Berlin')).toBe('Mon, Jan 5');
  });

  it('do not move a day without a time to the day before', () => {
    expect(formatDay('2026-03-01', CALENDAR)).toBe('Mar 1');
  });

  it('repeat nothing in a range of days', () => {
    // Intl puts thin spaces around the dash.
    const days = (from: string, to: string) => formatDays(from, to).replace(/\s/g, ' ');

    expect(days('2026-03-01', '2026-03-08')).toBe('Mar 1 – 8, 2026');
    expect(days('2025-12-30', '2026-01-02')).toBe('Dec 30, 2025 – Jan 2, 2026');
    expect(days('2026-03-01', '2026-03-01')).toBe('Mar 1, 2026');
  });
});

describe('in Arabic', () => {
  /** The browser adds marks that nobody sees, to keep signs beside their numbers. */
  const plain = (text: string) =>
    text.replaceAll(/[\u200e\u200f\u061c]/g, '').replaceAll('\u00a0', ' ');

  beforeEach(switchToArabic);

  it('numbers have the same digits as in English', () => {
    expect([formatNumber(1_234.5), formatPercent(59.6)].map(plain)).toEqual(['1,234.5', '59.6%']);
    expect([formatChange(4.2), formatChange(-4.2)].map(plain)).toEqual(['+4.2%', '-4.2%']);
    expect(plain(formatCompact(12_900))).toBe('12.9 ألف');
  });

  it('times are in the calendar that everybody uses, and name their zone', () => {
    expect(formatDateTime('2026-12-25T11:15:00Z', 'UTC')).toBe('25 ديسمبر، 11:15 بتوقيت UTC');
    expect(formatTimeWithSeconds('2026-12-25T11:15:07Z', 'UTC')).toBe('11:15:07 بتوقيت UTC');
    expect(withZone('اليوم', 'UTC')).toBe('اليوم (بتوقيت UTC)');
  });

  it('durations use the right form of each word', () => {
    expect([1, 2, 5, 30].map((count) => formatDuration(count * MINUTE))).toEqual([
      'دقيقة واحدة',
      'دقيقتان',
      '5 دقائق',
      '30 دقيقة',
    ]);
    expect(formatPreciseDuration(117 * MINUTE)).toBe('1 س 57 د');
    expect([formatGroup(0, 1, 'hours'), formatGroup(1, 4, 'hours')]).toEqual([
      'أقل من ساعة',
      'من 1 إلى 4 ساعات',
    ]);
    expect(formatAgo(2 * MINUTE)).toBe('قبل دقيقتين');
  });
});
