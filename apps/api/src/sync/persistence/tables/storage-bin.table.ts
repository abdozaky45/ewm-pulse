import type { StorageBin } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

export function storageBinTable(database: DatabaseContext): SyncedTable<StorageBin> {
  return {
    get delegate() {
      return database.client.storageBin;
    },
    keyOf: ({ binCode }) => binCode,
    async find(records) {
      const rows = await database.client.storageBin.findMany({
        where: {
          warehouseCode: records[0]?.warehouseCode ?? '',
          binCode: { in: records.map(({ binCode }) => binCode) },
        },
        select: { ...STORED_VERSION, binCode: true },
      });
      return rows.map((row) => toStoredVersion(row, row.binCode));
    },
    create: (rows) =>
      database.client.storageBin.createMany({
        data: rows.map(({ record, columns }) => ({ ...record, ...columns })),
      }),
    update: (id, record, columns) =>
      database.client.storageBin.update({ where: { id }, data: { ...record, ...columns } }),
  };
}
