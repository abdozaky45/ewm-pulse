import type { DeliveryOrder } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

/** The items have no state of their own. They are written together with their delivery. */
export function deliveryOrderTable(database: DatabaseContext): SyncedTable<DeliveryOrder> {
  const keyOf = ({
    direction,
    deliveryNumber,
  }: Pick<DeliveryOrder, 'direction' | 'deliveryNumber'>) => `${direction}/${deliveryNumber}`;

  return {
    get delegate() {
      return database.client.deliveryOrder;
    },
    keyOf,
    async find(records) {
      const rows = await database.client.deliveryOrder.findMany({
        where: {
          warehouseCode: records[0]?.warehouseCode ?? '',
          deliveryNumber: { in: records.map(({ deliveryNumber }) => deliveryNumber) },
        },
        select: { ...STORED_VERSION, direction: true, deliveryNumber: true },
      });
      return rows.map((row) => toStoredVersion(row, keyOf(row)));
    },
    create: (rows) =>
      database.runInTransaction(async () => {
        const deliveries = rows.map(({ record: { items, ...delivery }, columns }) => ({
          key: keyOf(delivery),
          items,
          row: { ...delivery, ...columns },
        }));
        const created = await database.client.deliveryOrder.createManyAndReturn({
          data: deliveries.map(({ row }) => row),
          select: { id: true, direction: true, deliveryNumber: true },
        });
        const ids = new Map(created.map((row) => [keyOf(row), row.id]));
        await database.client.deliveryOrderItem.createMany({
          data: deliveries.flatMap(({ key, items }) =>
            items.map((item) => ({ ...item, deliveryOrderId: ids.get(key) ?? '' })),
          ),
        });
      }),
    update: (id, { items, ...delivery }, columns) =>
      // Prisma does all of this in one transaction.
      database.client.deliveryOrder.update({
        where: { id },
        data: {
          ...delivery,
          ...columns,
          items: { deleteMany: {}, createMany: { data: [...items] } },
        },
      }),
  };
}
