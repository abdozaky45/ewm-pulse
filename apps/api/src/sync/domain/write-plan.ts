import { hashContent } from './content-hash';

/** What is stored of a record already. */
export interface StoredVersion {
  readonly id: string;
  /** The key that SAP knows the record by. */
  readonly key: string;
  readonly contentHash: string;
  readonly isDeleted: boolean;
}

export interface NewVersion<T> {
  readonly record: T;
  readonly contentHash: string;
}

export interface WritePlan<T> {
  readonly created: readonly NewVersion<T>[];
  readonly updated: readonly (NewVersion<T> & { readonly id: string })[];
  /** There is nothing to write but that they were seen. */
  readonly unchangedIds: readonly string[];
}

/**
 * Compares records from SAP with what is stored. A record that comes back after it was deleted counts as
 * updated, also when its content is the same.
 */
export function planWrites<T extends object>(
  records: readonly T[],
  keyOf: (record: T) => string,
  storedVersions: readonly StoredVersion[],
): WritePlan<T> {
  const stored = new Map(storedVersions.map((version) => [version.key, version]));
  // SAP can send a record twice when it changes between two pages. The last one is the latest.
  const unique = new Map(records.map((record) => [keyOf(record), record]));

  const created: NewVersion<T>[] = [];
  const updated: (NewVersion<T> & { id: string })[] = [];
  const unchangedIds: string[] = [];
  for (const [key, record] of unique) {
    const contentHash = hashContent(record);
    const known = stored.get(key);
    if (!known) {
      created.push({ record, contentHash });
    } else if (known.contentHash !== contentHash || known.isDeleted) {
      updated.push({ id: known.id, record, contentHash });
    } else {
      unchangedIds.push(known.id);
    }
  }
  return { created, updated, unchangedIds };
}
