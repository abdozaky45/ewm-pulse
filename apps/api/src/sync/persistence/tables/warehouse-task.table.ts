import type { WarehouseTask } from '../../../ewm';
import type { DatabaseContext } from '../../../shared/database/database-context';
import { STORED_VERSION, type SyncedTable, toStoredVersion } from '../synced-table';

export function warehouseTaskTable(database: DatabaseContext): SyncedTable<WarehouseTask> {
  return {
    get delegate() {
      return database.client.warehouseTask;
    },
    keyOf: ({ taskNumber }) => taskNumber,
    async find(records) {
      const rows = await database.client.warehouseTask.findMany({
        where: {
          warehouseCode: records[0]?.warehouseCode ?? '',
          taskNumber: { in: records.map(({ taskNumber }) => taskNumber) },
        },
        select: { ...STORED_VERSION, taskNumber: true },
      });
      return rows.map((row) => toStoredVersion(row, row.taskNumber));
    },
    create: (rows) =>
      database.client.warehouseTask.createMany({
        data: rows.map(({ record, columns }) => ({ ...toRow(record), ...columns })),
      }),
    update: (id, record, columns) =>
      database.client.warehouseTask.update({
        where: { id },
        data: { ...toRow(record), ...columns },
      }),
  };
}

function toRow({ source, destination, ...task }: WarehouseTask) {
  return {
    ...task,
    sourceStorageTypeCode: source.storageTypeCode,
    sourceBinCode: source.binCode,
    destinationStorageTypeCode: destination.storageTypeCode,
    destinationBinCode: destination.binCode,
  };
}
