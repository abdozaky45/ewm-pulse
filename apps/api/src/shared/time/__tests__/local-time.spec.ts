import {
  addDays,
  daysBetween,
  findTimeZone,
  localTimeOf,
  startOfDay,
  startOfHour,
  weekdayOf,
} from '../local-time';

const HOUR = 60 * 60_000;

describe('findTimeZone', () => {
  it('knows names, however they are written', () => {
    expect(findTimeZone('Europe/Berlin')).toBe('Europe/Berlin');
    expect(findTimeZone('africa/cairo')).toBe('Africa/Cairo');
    expect(findTimeZone('UTC')).toBe('UTC');
  });

  it.each(['Mars/Olympus', 'Berlin', '', ' ', '+02:00', '2'])('has no zone called "%s"', (name) => {
    expect(findTimeZone(name)).toBeUndefined();
  });
});

describe('localTimeOf', () => {
  it.each([
    ['UTC', '2026-03-18', 23],
    ['Africa/Cairo', '2026-03-19', 1],
    ['Asia/Kolkata', '2026-03-19', 5],
    ['America/New_York', '2026-03-18', 19],
  ])('says what the clocks in %s show', (timeZone, date, hour) => {
    expect(localTimeOf(new Date('2026-03-18T23:45:10.500Z'), timeZone)).toEqual({ date, hour });
  });

  it('calls midnight 0 o’clock, not 24', () => {
    expect(localTimeOf(new Date('2026-03-18T00:00:00Z'), 'UTC').hour).toBe(0);
  });
});

describe('startOfDay', () => {
  it.each([
    ['UTC', '2026-03-18', '2026-03-18T00:00:00Z'],
    ['Asia/Kolkata', '2026-03-18', '2026-03-17T18:30:00Z'],
    ['America/New_York', '2026-01-15', '2026-01-15T05:00:00Z'],
    ['America/New_York', '2026-07-15', '2026-07-15T04:00:00Z'],
    // The days on which the clocks change, and those after them.
    ['Europe/Berlin', '2026-03-29', '2026-03-28T23:00:00Z'],
    ['Europe/Berlin', '2026-03-30', '2026-03-29T22:00:00Z'],
    ['Europe/Berlin', '2026-10-25', '2026-10-24T22:00:00Z'],
    ['Europe/Berlin', '2026-10-26', '2026-10-25T23:00:00Z'],
  ])('is midnight in %s on %s', (timeZone, date, expected) => {
    expect(startOfDay(date, timeZone)).toEqual(new Date(expected));
  });

  it('is one o’clock on the day on which Cairo skips midnight', () => {
    const start = startOfDay('2026-04-24', 'Africa/Cairo');

    expect(start).toEqual(new Date('2026-04-23T22:00:00Z'));
    expect(localTimeOf(start, 'Africa/Cairo')).toEqual({ date: '2026-04-24', hour: 1 });
    expect(localTimeOf(new Date(start.getTime() - 1), 'Africa/Cairo')).toEqual({
      date: '2026-04-23',
      hour: 23,
    });
  });

  it('is the first of two midnights, where the clocks go back to it', () => {
    // On 1 November 2026, Havana goes from one o’clock back to midnight.
    expect(startOfDay('2026-11-01', 'America/Havana')).toEqual(new Date('2026-11-01T04:00:00Z'));
  });

  it.each([
    ['Europe/Berlin', '2026-03-29', 23],
    ['Europe/Berlin', '2026-10-25', 25],
    ['Africa/Cairo', '2026-04-24', 23],
    ['Africa/Cairo', '2026-10-29', 25],
    ['UTC', '2026-03-29', 24],
  ])('makes the day in %s on %s have %i hours', (timeZone, date, hours) => {
    const length =
      startOfDay(addDays(date, 1), timeZone).getTime() - startOfDay(date, timeZone).getTime();

    expect(length / HOUR).toBe(hours);
  });
});

describe('daysBetween', () => {
  it('has every day with a part in the range, whole, and without a gap', () => {
    const from = new Date('2026-03-28T15:00:00Z');
    const until = new Date('2026-03-30T08:00:00Z');

    expect(daysBetween(from, until, 'Europe/Berlin')).toEqual([
      {
        date: '2026-03-28',
        startsAt: new Date('2026-03-27T23:00:00Z'),
        endsAt: new Date('2026-03-28T23:00:00Z'),
      },
      {
        date: '2026-03-29',
        startsAt: new Date('2026-03-28T23:00:00Z'),
        endsAt: new Date('2026-03-29T22:00:00Z'),
      },
      {
        date: '2026-03-30',
        startsAt: new Date('2026-03-29T22:00:00Z'),
        endsAt: new Date('2026-03-30T22:00:00Z'),
      },
    ]);
  });

  it('leaves out the day that begins at the end of the range', () => {
    const day = (date: string) => new Date(`${date}T00:00:00Z`);
    const dates = (from: Date, until: Date) =>
      daysBetween(from, until, 'UTC').map(({ date }) => date);

    expect(dates(day('2026-03-18'), day('2026-03-20'))).toEqual(['2026-03-18', '2026-03-19']);
    expect(dates(day('2026-03-18'), day('2026-03-18'))).toEqual([]);
    expect(dates(day('2026-03-19'), day('2026-03-18'))).toEqual([]);
  });
});

it('finds the last full hour on the clock', () => {
  const time = new Date('2026-03-18T10:20:30.400Z');

  expect(startOfHour(time, 'Europe/Berlin')).toEqual(new Date('2026-03-18T10:00:00Z'));
  expect(startOfHour(time, 'Asia/Kolkata')).toEqual(new Date('2026-03-18T09:30:00Z'));
});

it('counts days across months and years', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  expect(weekdayOf('2026-03-18')).toBe('wednesday');
});
