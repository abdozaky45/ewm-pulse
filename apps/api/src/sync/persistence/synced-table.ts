import type { StoredVersion } from '../domain/write-plan';

/** The columns that every synced table has besides those of the record. */
export interface SyncColumns {
  readonly contentHash: string;
  readonly lastSeenAt: Date;
  readonly deletedAt: null;
}

export interface NewRow<T> {
  readonly record: T;
  readonly columns: SyncColumns & { readonly firstSeenAt: Date };
}

/** What Prisma can do in the same way for every synced table. */
interface SyncedDelegate {
  updateMany(args: {
    where: {
      id?: { in: string[] };
      warehouseCode?: string;
      deletedAt?: null;
      lastSeenAt?: { not: Date };
    };
    data: { lastSeenAt: Date } | { deletedAt: Date };
  }): PromiseLike<{ count: number }>;
  count(args: { where: { deletedAt: null } }): PromiseLike<number>;
}

/** What differs from table to table: the key, and how a record becomes a row. */
export interface SyncedTable<T> {
  /** Read for every use, so that it takes part in a running transaction. */
  readonly delegate: SyncedDelegate;
  readonly keyOf: (record: T) => string;
  /** Finds what is stored of these records, which are all of the same warehouse. */
  readonly find: (records: readonly T[]) => Promise<readonly StoredVersion[]>;
  readonly create: (rows: readonly NewRow<T>[]) => PromiseLike<unknown>;
  readonly update: (id: string, record: T, columns: SyncColumns) => PromiseLike<unknown>;
}

interface StoredRow {
  readonly id: string;
  readonly contentHash: string;
  readonly deletedAt: Date | null;
}

/** The columns to select in `find`, besides the key. */
export const STORED_VERSION = { id: true, contentHash: true, deletedAt: true } as const;

export function toStoredVersion(
  { id, contentHash, deletedAt }: StoredRow,
  key: string,
): StoredVersion {
  return { id, key, contentHash, isDeleted: deletedAt !== null };
}
