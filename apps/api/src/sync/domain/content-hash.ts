import { createHash } from 'node:crypto';

/** The same for two records with the same content, in whatever order their fields are. */
export function hashContent(record: object): string {
  return createHash('sha256').update(JSON.stringify(record, sortKeys)).digest('hex');
}

function sortKeys(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  return Object.fromEntries(Object.entries(value).toSorted(([a], [b]) => (a < b ? -1 : 1)));
}
