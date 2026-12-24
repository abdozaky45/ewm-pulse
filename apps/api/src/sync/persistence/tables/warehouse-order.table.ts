import type { WarehouseOrder } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

export function warehouseOrderTable(database: DatabaseContext): SyncedTable<WarehouseOrder> {
  return {
    get delegate() {
      return database.client.warehouseOrder;
    },
    keyOf: ({ orderNumber }) => orderNumber,
    async find(records) {
      const rows = await database.client.warehouseOrder.findMany({
        where: {
          warehouseCode: records[0]?.warehouseCode ?? '',
          orderNumber: { in: records.map(({ orderNumber }) => orderNumber) },
        },
        select: { ...STORED_VERSION, orderNumber: true },
      });
      return rows.map((row) => toStoredVersion(row, row.orderNumber));
    },
    create: (rows) =>
      database.client.warehouseOrder.createMany({
        data: rows.map(({ record, columns }) => ({ ...record, ...columns })),
      }),
    update: (id, record, columns) =>
      database.client.warehouseOrder.update({ where: { id }, data: { ...record, ...columns } }),
  };
}
