import { planWrites } from '../domain/write-plan';
import type { RecordStore } from '../ports/record-stores.port';
import type { SyncedTable } from './synced-table';

/** Keeps the number of values in one statement below PostgreSQL's limit of 65,535. */
const RECORDS_PER_STATEMENT = 500;

/**
 * Writes the records of one entity. The statements of a page are not in a transaction, because every record
 * stands for itself: when one fails, the next run writes the rest.
 */
export class PrismaRecordStore<T extends object> implements RecordStore<T> {
  constructor(private readonly table: SyncedTable<T>) {}

  async save(records: readonly T[], seenAt: Date): Promise<number> {
    let stored = 0;
    for (let start = 0; start < records.length; start += RECORDS_PER_STATEMENT) {
      stored += await this.saveSome(records.slice(start, start + RECORDS_PER_STATEMENT), seenAt);
    }
    return stored;
  }

  private async saveSome(records: readonly T[], seenAt: Date): Promise<number> {
    const { delegate, keyOf, find, create, update } = this.table;
    const { created, updated, unchangedIds } = planWrites(records, keyOf, await find(records));

    if (created.length > 0) {
      await create(
        created.map(({ record, contentHash }) => ({
          record,
          columns: { contentHash, firstSeenAt: seenAt, lastSeenAt: seenAt, deletedAt: null },
        })),
      );
    }
    for (const { id, record, contentHash } of updated) {
      await update(id, record, { contentHash, lastSeenAt: seenAt, deletedAt: null });
    }
    if (unchangedIds.length > 0) {
      await delegate.updateMany({
        where: { id: { in: [...unchangedIds] } },
        data: { lastSeenAt: seenAt },
      });
    }
    return created.length + updated.length;
  }

  async removeUnseen(warehouseCode: string | null, seenAt: Date): Promise<number> {
    const { count } = await this.table.delegate.updateMany({
      where: {
        ...(warehouseCode !== null && { warehouseCode }),
        deletedAt: null,
        lastSeenAt: { not: seenAt },
      },
      data: { deletedAt: seenAt },
    });
    return count;
  }

  async count(): Promise<number> {
    return this.table.delegate.count({ where: { deletedAt: null } });
  }
}
