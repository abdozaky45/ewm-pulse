/** Fixed, because the interface is in English and numbers in another locale would not match it. */
const LOCALE = 'en';

const COMPACT_FROM = 10_000;

const full = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
const change = new Intl.NumberFormat(LOCALE, {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});
const time = new Intl.DateTimeFormat(LOCALE, { timeStyle: 'medium', hourCycle: 'h23' });
const dateTime = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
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

/** `+4.2%` for the ratio `0.042` */
export function formatChange(ratio: number): string {
  return change.format(ratio);
}

/** `20:41:05` */
export function formatTime(date: Date): string {
  return time.format(date);
}

/** `Jan 5, 20:41:05` */
export function formatDateTime(date: Date): string {
  return dateTime.format(date);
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

/** `just now` or `12 min ago` */
export function formatAgo(ms: number): string {
  return ms < 10 * SECOND ? 'just now' : `${formatDuration(Math.floor(ms / SECOND) * SECOND)} ago`;
}
