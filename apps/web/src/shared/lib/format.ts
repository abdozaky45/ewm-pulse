import { perLanguage, t } from '../i18n';

/**
 * How the app writes numbers, percentages, durations and times, so that they look the same on every page.
 *
 * Times take the time zone to show them in, which comes with the data: warehouses are looked at from elsewhere, and
 * everybody should see the same time. So a time always says which zone it is in, itself or in the title above it.
 *
 * All of them write in the language of the page, so call them while rendering, like `t`.
 */

const COMPACT_FROM = 10_000;

const full = numbers({});
const compact = numbers({ notation: 'compact' });
const signed = numbers({ signDisplay: 'exceptZero' });

function numbers(options: Intl.NumberFormatOptions) {
  return perLanguage(
    (locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1, ...options }),
  );
}

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** `12,900` */
export function formatNumber(value: number): string {
  return full().format(value);
}

/** `1,284` but `12.9K`, for where space is tight. */
export function formatCompact(value: number): string {
  return (Math.abs(value) < COMPACT_FROM ? full() : compact()).format(value);
}

/** `7K` and `10.5K`: the ticks of an axis all use the same form. */
export function formatTick(value: number): string {
  return compact().format(value);
}

/** `59.6%` for `59.6`: percentages arrive from the API as percent, not as a part of one. */
export function formatPercent(percent: number): string {
  return `${full().format(percent)}%`;
}

/** `+4.2%` for `4.2` */
export function formatChange(percent: number): string {
  return `${signed().format(percent)}%`;
}

/** `820 ms`, `3.2 s`, `12 min`, `5 h` or `3 d`: roughly, with one unit. */
export function formatDuration(ms: number): string {
  if (ms < SECOND) {
    return t('duration.ms', { count: Math.round(ms) });
  }
  if (ms < MINUTE) {
    return t('duration.s', { count: Math.round(ms / (SECOND / 10)) / 10 });
  }
  if (ms < HOUR) {
    return t('duration.min', { count: Math.floor(ms / MINUTE) });
  }
  // Up to two days in hours, because "1 d" could be anything from 24 to 47 of them.
  return ms < 2 * DAY
    ? t('duration.h', { count: Math.floor(ms / HOUR) })
    : t('duration.d', { count: Math.floor(ms / DAY) });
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
    whole > 0 && t(`duration.short.${major}`, { count: whole }),
    (rest > 0 || whole === 0) && t(`duration.short.${minor}`, { count: rest }),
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
export function formatGroup(from: number, to: number | null, unit: 'hours' | 'days'): string {
  if (to === null) {
    return t(`group.${unit}.over`, { count: from });
  }
  return from === 0
    ? t(`group.${unit}.under`, { count: to })
    : t(`group.${unit}.between`, { from, count: to });
}

const relative = perLanguage((locale) => new Intl.RelativeTimeFormat(locale));

/** `just now` or `12 minutes ago`, for a duration in milliseconds. */
export function formatAgo(ms: number): string {
  if (ms < 10 * SECOND) {
    return t('time.justNow');
  }
  const [unit, size] = AGO_UNITS.find(([, , until]) => ms < until) ?? (['day', DAY] as const);
  return relative().format(-Math.floor(ms / size), unit);
}

const AGO_UNITS = [
  ['second', SECOND, MINUTE],
  ['minute', MINUTE, HOUR],
  // Up to two days, for the same reason as above.
  ['hour', HOUR, 2 * DAY],
] as const;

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

/** One formatter for each time zone, in each language. */
const dateFormats = perLanguage((locale) => ({
  locale,
  formatters: new Map<string, Intl.DateTimeFormat>(),
}));

function formatterFor(style: keyof typeof STYLES, timeZone: string): Intl.DateTimeFormat {
  const { locale, formatters } = dateFormats();
  const key = `${style} ${timeZone}`;
  const formatter =
    formatters.get(key) ??
    new Intl.DateTimeFormat(locale, { ...STYLES[style], hourCycle: 'h23', timeZone });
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
  return t('time.titleWithZone', { title: text, zone: zoneName(timeZone) });
}

function inZone(time: string, timeZone: string): string {
  return t('time.withZone', { time, zone: zoneName(timeZone) });
}

/** `20:41:05 UTC` */
export function formatTimeWithSeconds(moment: Moment, timeZone: string): string {
  return inZone(formatMoment(moment, 'timeWithSeconds', timeZone), timeZone);
}

/** `Jan 5, 20:41 UTC` */
export function formatDateTime(moment: Moment, timeZone: string): string {
  return inZone(formatDateTimeTick(moment, timeZone), timeZone);
}

/** `Jan 5, 20:41:05 UTC` */
export function formatDateTimeWithSeconds(moment: Moment, timeZone: string): string {
  return inZone(formatDateTimeCell(moment, timeZone), timeZone);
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
