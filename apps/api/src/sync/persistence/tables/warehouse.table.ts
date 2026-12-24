import type { Warehouse } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

export function warehouseTable(database: DatabaseContext): SyncedTable<Warehouse> {
  return {
    get delegate() {
      return database.client.warehouse;
    },
    keyOf: ({ warehouseCode }) => warehouseCode,
    async find(records) {
      const rows = await database.client.warehouse.findMany({
        where: { warehouseCode: { in: records.map(({ warehouseCode }) => warehouseCode) } },
        select: { ...STORED_VERSION, warehouseCode: true },
      });
      return rows.map((row) => toStoredVersion(row, row.warehouseCode));
    },
    create: (rows) =>
      database.client.warehouse.createMany({
        data: rows.map(({ record, columns }) => ({ ...record, ...columns })),
      }),
    update: (id, record, columns) =>
      database.client.warehouse.update({ where: { id }, data: { ...record, ...columns } }),
  };
}
