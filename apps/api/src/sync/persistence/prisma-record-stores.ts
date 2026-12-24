import { Injectable } from '@nestjs/common';

import type { PhysicalStock, Warehouse } from '../../ewm';
import { DatabaseContext } from '../../shared/database/database-context';
import {
  type PhysicalStockStore,
  RecordStores,
  type WarehouseStore,
} from '../ports/record-stores.port';
import { PrismaRecordStore } from './prisma-record-store';
import { deliveryOrderTable } from './tables/delivery-order.table';
import { physicalStockTable } from './tables/physical-stock.table';
import { storageBinTable } from './tables/storage-bin.table';
import { storageTypeTable } from './tables/storage-type.table';
import { warehouseTable } from './tables/warehouse.table';
import { warehouseOrderTable } from './tables/warehouse-order.table';
import { warehouseTaskTable } from './tables/warehouse-task.table';

@Injectable()
export class PrismaRecordStores extends RecordStores {
  readonly warehouses: WarehouseStore;
  readonly storageTypes;
  readonly storageBins;
  readonly warehouseOrders;
  readonly warehouseTasks;
  readonly physicalStock: PhysicalStockStore;
  readonly deliveryOrders;

  constructor(database: DatabaseContext) {
    super();
    this.warehouses = new PrismaWarehouseStore(database);
    this.storageTypes = new PrismaRecordStore(storageTypeTable(database));
    this.storageBins = new PrismaRecordStore(storageBinTable(database));
    this.warehouseOrders = new PrismaRecordStore(warehouseOrderTable(database));
    this.warehouseTasks = new PrismaRecordStore(warehouseTaskTable(database));
    this.physicalStock = new PrismaPhysicalStockStore(database);
    this.deliveryOrders = new PrismaRecordStore(deliveryOrderTable(database));
  }
}

class PrismaWarehouseStore extends PrismaRecordStore<Warehouse> implements WarehouseStore {
  constructor(private readonly database: DatabaseContext) {
    super(warehouseTable(database));
  }

  async listCodes(): Promise<string[]> {
    const rows = await this.database.client.warehouse.findMany({
      where: { deletedAt: null },
      select: { warehouseCode: true },
      orderBy: { warehouseCode: 'asc' },
    });
    return rows.map(({ warehouseCode }) => warehouseCode);
  }
}

class PrismaPhysicalStockStore
  extends PrismaRecordStore<PhysicalStock>
  implements PhysicalStockStore
{
  constructor(private readonly database: DatabaseContext) {
    super(physicalStockTable(database));
  }

  /** Inside PostgreSQL, because the stock of a large warehouse has many thousands of rows. */
  async takeSnapshot(warehouseCode: string, takenAt: Date): Promise<void> {
    await this.database.client.$executeRaw`
      INSERT INTO stock_snapshots (
        warehouse_code, taken_at, product_code, batch_code, stock_type_code, quantity, unit,
        storage_type_code, bin_code
      )
      SELECT
        warehouse_code, ${takenAt}, product_code, batch_code, stock_type_code, sum(quantity), unit,
        storage_type_code, bin_code
      FROM physical_stock
      WHERE warehouse_code = ${warehouseCode} AND deleted_at IS NULL
      GROUP BY
        warehouse_code, product_code, batch_code, stock_type_code, unit, storage_type_code, bin_code`;
  }

  async removeSnapshotsBefore(warehouseCode: string, time: Date): Promise<void> {
    await this.database.client.stockSnapshot.deleteMany({
      where: { warehouseCode, takenAt: { lt: time } },
    });
  }
}
