import { createHash } from 'node:crypto';

/** SAP's codes that the mock uses. All of them are verified; see `docs/sap/ewm-primer.md`. */
export const OPEN = '';
export const ORDER_IN_PROCESS = 'D';
export const CONFIRMED = 'C';
export const CANCELED = 'A';
export const NOT_STARTED = '1';
export const PARTIALLY_COMPLETED = '2';
export const COMPLETED = '9';

/** Not set. Documents and items are numbers for SAP, so an empty one arrives as zero. */
export const NO_TEXT = '';
export const NO_NUMBER = '0';

/** For example `2026-03-31T08:15:00Z`. */
export function dateTime(time: number): string {
  return new Date(time).toISOString().replace('.000Z', 'Z');
}

/** A time that is still to come is not known yet. */
export function dateTimeIfPast(time: number, now: number): string | null {
  return time <= now ? dateTime(time) : null;
}

/** The latest of these times that has come. */
export function latestPast(times: readonly number[], now: number): string {
  return dateTime(Math.max(...times.filter((time) => time <= now)));
}

/** An ID that is always the same for the same subject. */
export function guid(...subject: readonly string[]): string {
  const digits = createHash('sha256').update(subject.join('/')).digest('hex').slice(0, 32);
  return digits.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}
