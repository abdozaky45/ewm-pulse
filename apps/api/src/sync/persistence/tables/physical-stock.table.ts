import type { PhysicalStock } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

export function physicalStockTable(database: DatabaseContext): SyncedTable<PhysicalStock> {
  return {
    get delegate() {
      return database.client.physicalStock;
    },
    keyOf: ({ stockKey }) => stockKey,
    async find(records) {
      const rows = await database.client.physicalStock.findMany({
        where: {
          warehouseCode: records[0]?.warehouseCode ?? '',
          stockKey: { in: records.map(({ stockKey }) => stockKey) },
        },
        select: { ...STORED_VERSION, stockKey: true },
      });
      return rows.map((row) => toStoredVersion(row, row.stockKey));
    },
    create: (rows) =>
      database.client.physicalStock.createMany({
        data: rows.map(({ record, columns }) => ({ ...toRow(record), ...columns })),
      }),
    update: (id, record, columns) =>
      database.client.physicalStock.update({
        where: { id },
        data: { ...toRow(record), ...columns },
      }),
  };
}

function toRow({ expiresOn, ...stock }: PhysicalStock) {
  return { ...stock, expiresOn: expiresOn === null ? null : new Date(expiresOn) };
}
