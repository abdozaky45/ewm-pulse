import type { PhysicalStock, StorageBin, Warehouse } from '../../../ewm';
import type { TransactionRunner } from '../../../shared/database/transaction-runner.port';
import type { SyncEntity } from '../../domain/sync-run';
import type { Watermark } from '../../domain/watermark';
import { planWrites } from '../../domain/write-plan';
import type { RecordStore, RecordStores } from '../../ports/record-stores.port';
import type {
  NewSyncRun,
  SyncRunOutcome,
  SyncRunRepository,
} from '../../ports/sync-run.repository.port';
import type { WatermarkKey, WatermarkRepository } from '../../ports/watermark.repository.port';

interface Stored<T> {
  id: string;
  key: string;
  contentHash: string;
  isDeleted: boolean;
  seenAt: Date;
  record: T;
}

/** Follows the same plan as the real store, but keeps the rows in a list. */
export class InMemoryStore<T extends { readonly warehouseCode: string }> implements RecordStore<T> {
  rows: Stored<T>[] = [];
  /** Set it to make the store fail. */
  failure: Error | undefined;

  constructor(private readonly keyOf: (record: T) => string) {}

  save(records: readonly T[], seenAt: Date): Promise<number> {
    if (this.failure) {
      return Promise.reject(this.failure);
    }
    const { created, updated, unchangedIds } = planWrites(records, this.keyOf, this.rows);
    const written = [
      ...created.map((it) => ({ ...it, id: this.keyOf(it.record) })),
      ...updated,
    ].map((it) => ({ ...it, key: this.keyOf(it.record), isDeleted: false, seenAt }));
    this.rows = [
      ...this.rows
        .filter(({ id }) => !written.some((it) => it.id === id))
        .map((row) => (unchangedIds.includes(row.id) ? { ...row, seenAt } : row)),
      ...written,
    ];
    return Promise.resolve(written.length);
  }

  removeUnseen(warehouseCode: string | null, seenAt: Date): Promise<number> {
    const unseen = this.rows.filter(
      (row) =>
        !row.isDeleted &&
        row.seenAt.getTime() !== seenAt.getTime() &&
        (warehouseCode === null || row.record.warehouseCode === warehouseCode),
    );
    for (const row of unseen) {
      row.isDeleted = true;
    }
    return Promise.resolve(unseen.length);
  }

  count(): Promise<number> {
    return Promise.resolve(this.live().length);
  }

  /** The keys of what SAP still has. */
  live(): string[] {
    return this.rows.filter(({ isDeleted }) => !isDeleted).map(({ key }) => key);
  }
}

export function inMemoryStores() {
  const warehouses = Object.assign(
    new InMemoryStore<Warehouse>(({ warehouseCode }) => warehouseCode),
    { listCodes: () => Promise.resolve(warehouses.live()) },
  );
  const snapshots: { warehouseCode: string; takenAt: Date }[] = [];
  const physicalStock = Object.assign(
    new InMemoryStore<PhysicalStock>(({ stockKey }) => stockKey),
    {
      takeSnapshot: (warehouseCode: string, takenAt: Date) => {
        snapshots.push({ warehouseCode, takenAt });
        return Promise.resolve();
      },
      removeSnapshotsBefore: () => Promise.resolve(),
      // The history is tested with a real database, which adds it up.
      findOldestSnapshot: () => Promise.resolve(null),
      addDailyTotals: () => Promise.resolve(),
      removeDailyTotalsBefore: () => Promise.resolve(),
    },
  );
  const stores = {
    warehouses,
    storageTypes: new InMemoryStore(() => ''),
    storageBins: new InMemoryStore<StorageBin>(({ binCode }) => binCode),
    warehouseOrders: new InMemoryStore(() => ''),
    warehouseTasks: new InMemoryStore(() => ''),
    physicalStock,
    deliveryOrders: new InMemoryStore(() => ''),
  } satisfies RecordStores;
  return { ...stores, snapshots };
}

export class InMemoryRuns implements SyncRunRepository {
  readonly all: (NewSyncRun & { id: string; outcome?: SyncRunOutcome })[] = [];

  start(run: NewSyncRun): Promise<{ id: string }> {
    const id = String(this.all.length);
    this.all.push({ ...run, id });
    return Promise.resolve({ id });
  }

  finish(id: string, outcome: SyncRunOutcome): Promise<void> {
    const run = this.all.find((it) => it.id === id);
    if (run) {
      run.outcome = outcome;
    }
    return Promise.resolve();
  }

  removeStartedBefore(): Promise<void> {
    return Promise.resolve();
  }

  // A sync only writes runs. Reading them is tested with a real database.
  readonly findLatest = notHere;
  readonly list = notHere;
  readonly count = notHere;
}

const notHere = (): Promise<never> => Promise.reject(new Error('Needs a real database'));

export class InMemoryWatermarks implements WatermarkRepository {
  private readonly all = new Map<string, Watermark & { adapter: string }>();

  find({ adapter, ...key }: WatermarkKey): Promise<Watermark | undefined> {
    const found = this.all.get(nameOf(key));
    return Promise.resolve(found?.adapter === adapter ? found : undefined);
  }

  save({ adapter, ...key }: WatermarkKey, watermark: Watermark): Promise<void> {
    this.all.set(nameOf(key), { ...watermark, adapter });
    return Promise.resolve();
  }
}

function nameOf({ entity, warehouseCode }: { entity: SyncEntity; warehouseCode: string }): string {
  return `${entity}/${warehouseCode}`;
}

/** Can't undo anything. What a rollback does is tested with a real database. */
export const NO_TRANSACTIONS: TransactionRunner = { run: (work) => work() };
