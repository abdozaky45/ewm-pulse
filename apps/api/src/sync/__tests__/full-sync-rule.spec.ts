import { afterAtMost, onSchedule } from '../domain/full-sync-rule';

const at = (time: string) => new Date(time);

describe('a full sync after a time', () => {
  it('is due once the last one is that long ago, and not before', () => {
    const isDue = afterAtMost(60_000);
    const last = at('2026-03-18T01:00:00.000Z');

    expect(isDue(last, at('2026-03-18T01:00:59.999Z'))).toBe(false);
    expect(isDue(last, at('2026-03-18T01:01:00.000Z'))).toBe(true);
  });
});

describe('a full sync on a schedule', () => {
  // 15 and 22 March 2026 are Sundays.
  const weekly = onSchedule({ weekdays: ['sunday'], hour: 2, timeZone: 'UTC' });

  it.each([
    ['is not due before its hour', '2026-03-15T02:03:00Z', '2026-03-22T01:59:59Z', false],
    ['is due from its hour on', '2026-03-15T02:03:00Z', '2026-03-22T02:00:00Z', true],
    ['is not due again after it was done', '2026-03-22T02:00:40Z', '2026-03-22T02:02:00Z', false],
    ['is made up for when it was missed', '2026-03-15T02:03:00Z', '2026-03-24T14:00:00Z', true],
    ['comes in the week of the first sync', '2026-03-19T10:00:00Z', '2026-03-22T02:00:00Z', true],
    ['is not due on another day', '2026-03-22T02:00:40Z', '2026-03-28T23:59:59Z', false],
  ])('%s', (_, last, now, expected) => {
    expect(weekly(at(last), at(now))).toBe(expected);
  });

  it('can have several days', () => {
    const isDue = onSchedule({ weekdays: ['monday', 'thursday'], hour: 0, timeZone: 'UTC' });

    expect(isDue(at('2026-03-16T00:01:00Z'), at('2026-03-18T23:59:00Z'))).toBe(false);
    expect(isDue(at('2026-03-16T00:01:00Z'), at('2026-03-19T00:00:00Z'))).toBe(true);
  });

  it('follows the clocks of the warehouse', () => {
    const isDue = onSchedule({ weekdays: ['sunday'], hour: 2, timeZone: 'Asia/Kolkata' });

    // Half past eight in the evening of Saturday in UTC.
    expect(isDue(at('2026-03-15T02:00:00Z'), at('2026-03-21T20:29:00Z'))).toBe(false);
    expect(isDue(at('2026-03-15T02:00:00Z'), at('2026-03-21T20:30:00Z'))).toBe(true);
  });

  it('is due at three when the clocks skip its hour', () => {
    const isDue = onSchedule({ weekdays: ['sunday'], hour: 2, timeZone: 'Europe/Berlin' });
    const last = at('2026-03-22T01:01:00Z');

    expect(isDue(last, at('2026-03-29T00:59:59Z'))).toBe(false);
    expect(isDue(last, at('2026-03-29T01:00:00Z'))).toBe(true);
  });

  it('is done once when its hour comes twice', () => {
    const isDue = onSchedule({ weekdays: ['sunday'], hour: 2, timeZone: 'Europe/Berlin' });

    // Two o’clock, and two o’clock again an hour later.
    expect(isDue(at('2026-10-18T00:01:00Z'), at('2026-10-25T00:00:00Z'))).toBe(true);
    expect(isDue(at('2026-10-25T00:01:00Z'), at('2026-10-25T01:00:00Z'))).toBe(false);
  });
});
