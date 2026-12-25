import { type BucketSize, bucketsOf, chooseBucketSize } from '../domain/buckets';

const HOUR = 60 * 60_000;
const range = (from: string, to: string, timeZone = 'Europe/Berlin') => ({
  from: new Date(from),
  to: new Date(to),
  timeZone,
});

/** Like `22:00–23:00`, in UTC. */
const cut = (wanted: ReturnType<typeof range>, size: BucketSize) =>
  bucketsOf(wanted, size).map(({ startsAt, endsAt }) =>
    [startsAt, endsAt].map((time) => time.toISOString().slice(5, 16)).join(' – '),
  );

describe('days', () => {
  it('begin at midnight on the clock, and the range cuts the first and the last', () => {
    expect(cut(range('2026-01-15T12:00:00Z', '2026-01-17T08:30:00Z'), 'day')).toEqual([
      '01-15T12:00 – 01-15T23:00',
      '01-15T23:00 – 01-16T23:00',
      '01-16T23:00 – 01-17T08:30',
    ]);
  });

  it.each([
    ['23 hours in spring', '2026-03-28T23:00:00Z', '2026-03-29T22:00:00Z', 23],
    ['25 hours in autumn', '2026-10-24T22:00:00Z', '2026-10-25T23:00:00Z', 25],
  ])('can have %s', (_, from, to, hours) => {
    const wanted = range(from, to);

    expect(bucketsOf(wanted, 'day')).toEqual([{ startsAt: wanted.from, endsAt: wanted.to }]);
    expect(bucketsOf(wanted, 'hour')).toHaveLength(hours);
  });

  it('begin at one o’clock where the clocks skip midnight', () => {
    expect(
      cut(range('2026-04-23T12:00:00Z', '2026-04-24T12:00:00Z', 'Africa/Cairo'), 'day'),
    ).toEqual(['04-23T12:00 – 04-23T22:00', '04-23T22:00 – 04-24T12:00']);
  });
});

describe('hours', () => {
  it('begin at a full hour on the clock, which is at half past in India', () => {
    const wanted = ['2026-01-15T12:10:00Z', '2026-01-15T14:00:00Z'] as const;

    expect(cut(range(...wanted), 'hour')).toEqual([
      '01-15T12:10 – 01-15T13:00',
      '01-15T13:00 – 01-15T14:00',
    ]);
    expect(cut(range(...wanted, 'Asia/Kolkata'), 'hour')).toEqual([
      '01-15T12:10 – 01-15T12:30',
      '01-15T12:30 – 01-15T13:30',
      '01-15T13:30 – 01-15T14:00',
    ]);
  });
});

it.each(['hour', 'day'] as const)('cuts by %s without a gap and without an overlap', (size) => {
  // Both clock changes of 2026 are in it.
  const wanted = range('2026-03-01T07:20:00Z', '2026-11-20T18:45:00Z');
  const buckets = bucketsOf(wanted, size);

  expect(buckets[0]?.startsAt).toEqual(wanted.from);
  expect(buckets.at(-1)?.endsAt).toEqual(wanted.to);
  expect(buckets.slice(1).map(({ startsAt }) => startsAt)).toEqual(
    buckets.slice(0, -1).map(({ endsAt }) => endsAt),
  );
});

it('has nothing to cut when the range is empty', () => {
  const empty = range('2026-01-15T12:00:00Z', '2026-01-15T12:00:00Z');

  expect(bucketsOf(empty, 'day')).toEqual([]);
  expect(bucketsOf(empty, 'hour')).toEqual([]);
});

describe('the size', () => {
  const days = (count: number) => {
    const to = new Date('2026-06-30T00:00:00Z');
    return { from: new Date(to.getTime() - count * 24 * HOUR), to, timeZone: 'UTC' };
  };

  it('is chosen by the length of the range', () => {
    expect(chooseBucketSize(days(2))).toBe('hour');
    expect(chooseBucketSize(days(3))).toBe('day');
  });

  it('can be asked for, but not hours for too many days', () => {
    expect(chooseBucketSize(days(1), 'day')).toBe('day');
    expect(chooseBucketSize(days(14), 'hour')).toBe('hour');
    expect(() => chooseBucketSize(days(15), 'hour')).toThrow('Some values are not valid.');
  });
});
