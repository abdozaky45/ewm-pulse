/**
 * Days and hours as a clock on the wall of the warehouse shows them. Plain functions, so `domain` may use them.
 * A date is written like `2026-03-18`.
 */

export const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface LocalTime {
  readonly date: string;
  readonly hour: number;
}

export interface LocalDay {
  readonly date: string;
  readonly startsAt: Date;
  /** The start of the next day. The clocks can make a day an hour shorter or longer. */
  readonly endsAt: Date;
}

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;

/**
 * The proper spelling of a time zone such as `Africa/Cairo`, or `undefined` when there is none of that name. A
 * fixed offset such as `+02:00` is not a name.
 */
export function findTimeZone(name: string): string | undefined {
  if (!/^[a-z]/i.test(name)) {
    return undefined;
  }
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: name }).resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function localTimeOf(time: Date, timeZone: string): LocalTime {
  const shown = new Date(time.getTime() + offsetAt(time.getTime(), timeZone));
  return { date: dateOf(shown), hour: shown.getUTCHours() };
}

/**
 * The first moment of a day. Where the clocks skip midnight, as in Cairo every spring, the day begins at one
 * o'clock.
 */
export function startOfDay(date: string, timeZone: string): Date {
  const midnight = Date.parse(date);
  // Clock changes are months apart, so at most one is near, and these are the offsets before and after it.
  const [before, after] = [midnight - DAY_MS, midnight + DAY_MS].map(
    (time) => midnight - offsetAt(time, timeZone),
  ) as [number, number];

  const showsMidnight = (time: number) => time + offsetAt(time, timeZone) === midnight;
  // The earlier one comes first where midnight happens twice.
  const start = [before, after].toSorted((a, b) => a - b).find(showsMidnight);
  return new Date(start ?? before);
}

/** All days that have a part in the time from `from` until just before `until`. */
export function daysBetween(from: Date, until: Date, timeZone: string): LocalDay[] {
  const days: LocalDay[] = [];
  if (from >= until) {
    return days;
  }
  let { date } = localTimeOf(from, timeZone);
  let startsAt = startOfDay(date, timeZone);
  while (startsAt < until) {
    const next = addDays(date, 1);
    const endsAt = startOfDay(next, timeZone);
    days.push({ date, startsAt, endsAt });
    [date, startsAt] = [next, endsAt];
  }
  return days;
}

/** The last full hour on the clock, which in some places is at half past in UTC. */
export function startOfHour(time: Date, timeZone: string): Date {
  const shown = time.getTime() + offsetAt(time.getTime(), timeZone);
  return new Date(time.getTime() - (shown % HOUR_MS));
}

export function addDays(date: string, days: number): string {
  return dateOf(new Date(Date.parse(date) + days * DAY_MS));
}

export function weekdayOf(date: string): Weekday {
  return WEEKDAYS[new Date(date).getUTCDay()] ?? 'sunday';
}

/** How far the clocks are ahead of UTC at that moment, in milliseconds. */
function offsetAt(time: number, timeZone: string): number {
  const parts = new Map(
    formatterFor(timeZone)
      .formatToParts(time)
      .map(({ type, value }) => [type, Number(value)]),
  );
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? 0;
  const shown = Date.UTC(
    part('year'),
    part('month') - 1,
    part('day'),
    part('hour'),
    part('minute'),
    part('second'),
  );
  return shown - Math.floor(time / 1000) * 1000;
}

/** Creating one takes longer than using it a hundred times. */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const formatter =
    formatters.get(timeZone) ??
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
  formatters.set(timeZone, formatter);
  return formatter;
}

function dateOf(time: Date): string {
  return time.toISOString().slice(0, 10);
}
