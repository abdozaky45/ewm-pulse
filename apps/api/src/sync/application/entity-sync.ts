import type { Pages } from '../../ewm';
import type { FullSyncRule } from '../domain/full-sync-rule';
import { latestOf } from '../domain/watermark';
import type { RecordStore } from '../ports/record-stores.port';

export interface PageOutcome {
  readonly fetched: number;
  readonly stored: number;
  readonly latestChange: Date | null;
}

/**
 * How one entity gets from SAP into our database. The warehouse is `null` for the list of warehouses, which
 * is the only entity that doesn't belong to one.
 */
export interface EntitySync {
  /** Whether SAP can tell what has changed. If not, every run is a full one. */
  readonly hasChanges: boolean;
  /** For entities whose changes don't tell everything. */
  readonly needsFullSync?: FullSyncRule | undefined;
  /**
   * Reads and writes page by page.
   *
   * @param changedSince set when only the changes are wanted.
   * @param seenAt the start of the run.
   */
  transfer(
    query: { readonly warehouseCode: string | null; readonly changedSince?: Date | undefined },
    seenAt: Date,
  ): AsyncGenerator<PageOutcome, void, undefined>;
  removeUnseen(warehouseCode: string | null, seenAt: Date): Promise<number>;
  /** Runs in the transaction that marks the run as succeeded. */
  complete?(warehouseCode: string | null, seenAt: Date): Promise<void>;
  /** Runs after that. The run has succeeded, even if this fails. */
  cleanUp?(warehouseCode: string | null, now: Date): Promise<void>;
}

interface WarehouseQuery {
  readonly warehouseCode: string;
  readonly changedSince?: Date;
}

interface PerWarehouse<T> {
  readonly store: RecordStore<T>;
  readonly read: (query: WarehouseQuery) => Pages<T>;
  /** Every time in a record that says that it has changed. Leave it out if SAP can't list changes. */
  readonly changesOf?: (record: T) => readonly (Date | null)[];
  readonly needsFullSync?: FullSyncRule;
  readonly complete?: (warehouseCode: string, seenAt: Date) => Promise<void>;
  readonly cleanUp?: (warehouseCode: string, now: Date) => Promise<void>;
}

/** For everything that belongs to a warehouse. */
export function perWarehouse<T>(definition: PerWarehouse<T>): EntitySync {
  const { store, read, changesOf, needsFullSync, complete, cleanUp } = definition;

  return {
    hasChanges: changesOf !== undefined,
    needsFullSync,
    transfer: ({ warehouseCode, changedSince }, seenAt) => {
      const query = { warehouseCode: known(warehouseCode), ...(changedSince && { changedSince }) };
      return transferPages(read(query), store, seenAt, changesOf);
    },
    removeUnseen: (code, seenAt) => store.removeUnseen(code, seenAt),
    ...(complete && { complete: (code, seenAt) => complete(known(code), seenAt) }),
    ...(cleanUp && { cleanUp: (code, now) => cleanUp(known(code), now) }),
  };
}

export async function* transferPages<T>(
  pages: Pages<T>,
  store: RecordStore<T>,
  seenAt: Date,
  changesOf: (record: T) => readonly (Date | null)[] = () => [],
): AsyncGenerator<PageOutcome, void, undefined> {
  for await (const page of pages) {
    yield {
      fetched: page.length,
      stored: await store.save(page, seenAt),
      latestChange: latestOf(page.flatMap(changesOf)),
    };
  }
}

function known(warehouseCode: string | null): string {
  if (warehouseCode === null) {
    throw new TypeError('This entity is synced for one warehouse at a time');
  }
  return warehouseCode;
}
