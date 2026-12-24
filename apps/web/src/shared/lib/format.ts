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
