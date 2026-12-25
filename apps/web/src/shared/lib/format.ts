/**
 * How the app writes numbers, percentages, durations and times, so that they look the same on every page.
 *
 * Times take the time zone to show them in, which comes with the data: warehouses are looked at from elsewhere, and
 * everybody should see the same time. So a time always says which zone it is in, itself or in the title above it.
 */

/** Fixed, because the interface is in English and numbers in another locale would not match it. */
const LOCALE = 'en';

const COMPACT_FROM = 10_000;

const full = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
const signed = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** `12,900` */
export function formatNumber(value: number): string {
  return full.format(value);
}

/** `1,284` but `12.9K`, for where space is tight. */
export function formatCompact(value: number): string {
  return (Math.abs(value) < COMPACT_FROM ? full : compact).format(value);
}

/** `7K` and `10.5K`: the ticks of an axis all use the same form. */
export function formatTick(value: number): string {
  return compact.format(value);
}

/** `59.6%` for `59.6`: percentages arrive from the API as percent, not as a part of one. */
export function formatPercent(percent: number): string {
  return `${full.format(percent)}%`;
}

/** `+4.2%` for `4.2` */
export function formatChange(percent: number): string {
  return `${signed.format(percent)}%`;
}

/** `820 ms`, `3.2 s`, `12 min`, `5 h` or `3 d`: roughly, with one unit. */
export function formatDuration(ms: number): string {
  if (ms < SECOND) {
    return `${full.format(Math.round(ms))} ms`;
  }
  if (ms < MINUTE) {
    return `${full.format(ms / SECOND)} s`;
  }
  if (ms < HOUR) {
    return `${full.format(Math.floor(ms / MINUTE))} min`;
  }
  // Up to two days in hours, because "1 d" could be anything from 24 to 47 of them.
  return ms < 2 * DAY
    ? `${full.format(Math.floor(ms / HOUR))} h`
    : `${full.format(Math.floor(ms / DAY))} d`;
}

const UNITS = { s: SECOND, min: MINUTE, h: HOUR, d: DAY };
type Unit = keyof typeof UNITS;

/** `45 s`, `12 min 30 s`, `1 h 57 min` or `2 d 5 h`: for durations that are compared with each other. */
export function formatPreciseDuration(ms: number): string {
  const [, precision] = unitsFor(ms);
  const rounded = Math.round(ms / UNITS[precision]) * UNITS[precision];
  // Again, because 59 min 59.9 s has become an hour.
  const [major, minor] = unitsFor(rounded);
  const whole = Math.floor(rounded / UNITS[major]);
  const rest = (rounded % UNITS[major]) / UNITS[minor];

  const parts = [
    whole > 0 && `${full.format(whole)} ${major}`,
    (rest > 0 || whole === 0) && `${String(rest)} ${minor}`,
  ];
  return parts.filter(Boolean).join(' ');
}

function unitsFor(ms: number): [major: Unit, minor: Unit] {
  if (ms < HOUR) {
    return ['min', 's'];
  }
  return ms < DAY ? ['h', 'min'] : ['d', 'h'];
}

/** `Under 1 h`, `1–4 h` or `24 h or more`: a group of durations, where `to` is not part of it. */
export function formatGroup(from: number, to: number | null, unit: string): string {
  if (to === null) {
    return `${String(from)} ${unit} or more`;
  }
  return from === 0 ? `Under ${String(to)} ${unit}` : `${String(from)}–${String(to)} ${unit}`;
}

/** `just now` or `12 min ago` */
export function formatAgo(ms: number): string {
  return ms < 10 * SECOND ? 'just now' : `${formatDuration(Math.floor(ms / SECOND) * SECOND)} ago`;
}

/** A moment, as the API sends it or as this computer has it. */
type Moment = string | Date;

const STYLES = {
  time: { hour: '2-digit', minute: '2-digit' },
  timeWithSeconds: { hour: '2-digit', minute: '2-digit', second: '2-digit' },
  dateTime: { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
  dateTimeWithSeconds: {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  },
  day: { month: 'short', day: 'numeric' },
  weekday: { weekday: 'short', month: 'short', day: 'numeric' },
  dayWithYear: { year: 'numeric', month: 'short', day: 'numeric' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

/** Creating one takes longer than using it a hundred times. */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(style: keyof typeof STYLES, timeZone: string): Intl.DateTimeFormat {
  const key = `${style} ${timeZone}`;
  const formatter =
    formatters.get(key) ??
    new Intl.DateTimeFormat(LOCALE, { ...STYLES[style], hourCycle: 'h23', timeZone });
  formatters.set(key, formatter);
  return formatter;
}

function formatMoment(moment: Moment, style: keyof typeof STYLES, timeZone: string): string {
  return formatterFor(style, timeZone).format(new Date(moment));
}

/** How to name a time zone: `UTC`, or the place whose clocks it means, such as `Europe/Berlin`. */
export function zoneName(timeZone: string): string {
  return timeZone === 'Etc/UTC' ? 'UTC' : timeZone;
}

/** `Day (UTC)`: the title of an axis or a column whose times don't repeat the zone, or one of these times alone. */
export function withZone(text: string, timeZone: string): string {
  return `${text} (${zoneName(timeZone)})`;
}

/** `20:41:05 UTC` */
export function formatTimeWithSeconds(moment: Moment, timeZone: string): string {
  return `${formatMoment(moment, 'timeWithSeconds', timeZone)} ${zoneName(timeZone)}`;
}

/** `Jan 5, 20:41 UTC` */
export function formatDateTime(moment: Moment, timeZone: string): string {
  return `${formatMoment(moment, 'dateTime', timeZone)} ${zoneName(timeZone)}`;
}

/** `Jan 5, 20:41:05 UTC` */
export function formatDateTimeWithSeconds(moment: Moment, timeZone: string): string {
  return `${formatDateTimeCell(moment, timeZone)} ${zoneName(timeZone)}`;
}

/** `Jan 5, 20:41:05`, for a column. Its title must name the zone; see `withZone`. */
export function formatDateTimeCell(moment: Moment, timeZone: string): string {
  return formatMoment(moment, 'dateTimeWithSeconds', timeZone);
}

/** `20:41`, for an axis. Its title must name the zone. */
export function formatTimeTick(moment: Moment, timeZone: string): string {
  return formatMoment(moment, 'time', timeZone);
}

/** `Jan 5, 20:41`, for an axis. Its title must name the zone. */
export function formatDateTimeTick(moment: Moment, timeZone: string): string {
  return formatMoment(moment, 'dateTime', timeZone);
}

/** `Jan 5` */
export function formatDay(moment: Moment, timeZone: string): string {
  return formatMoment(moment, 'day', timeZone);
}

/** `Mon, Jan 5` */
export function formatWeekday(moment: Moment, timeZone: string): string {
  return formatMoment(moment, 'weekday', timeZone);
}

/** `Mar 1 – 8, 2026`, for two days such as `2026-03-01`. These are the same in every time zone. */
export function formatDays(from: string, to: string): string {
  return formatterFor('dayWithYear', CALENDAR).formatRange(new Date(from), new Date(to));
}

/** The time zone to format a day such as `2026-03-01` in, which JavaScript takes for its midnight in UTC. */
export const CALENDAR = 'UTC';
