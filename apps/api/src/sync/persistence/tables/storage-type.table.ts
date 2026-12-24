import type { StorageType } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

export function storageTypeTable(database: DatabaseContext): SyncedTable<StorageType> {
  return {
    get delegate() {
      return database.client.storageType;
    },
    keyOf: ({ storageTypeCode }) => storageTypeCode,
    async find(records) {
      const rows = await database.client.storageType.findMany({
        where: {
          warehouseCode: records[0]?.warehouseCode ?? '',
          storageTypeCode: { in: records.map(({ storageTypeCode }) => storageTypeCode) },
        },
        select: { ...STORED_VERSION, storageTypeCode: true },
      });
      return rows.map((row) => toStoredVersion(row, row.storageTypeCode));
    },
    create: (rows) =>
      database.client.storageType.createMany({
        data: rows.map(({ record, columns }) => ({ ...record, ...columns })),
      }),
    update: (id, record, columns) =>
      database.client.storageType.update({ where: { id }, data: { ...record, ...columns } }),
  };
}
