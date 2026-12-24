import { z } from 'zod';

/** For example `2026-03-31T08:15:00Z`. */
export const sapDateTime = z.iso.datetime({ offset: true });

/** What SAP means by an empty field: `''`, or `'0'` for the number of a document or an item. */
export function textOrNull(value: string): string | null {
  return value === '' ? null : value;
}

export function numberOrNull(value: string): string | null {
  return /^0*$/.test(value) ? null : value;
}

export function dateOrNull(value: string | null): Date | null {
  return value === null ? null : new Date(value);
}
