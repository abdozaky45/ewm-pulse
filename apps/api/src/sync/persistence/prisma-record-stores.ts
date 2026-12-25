import { Injectable } from '@nestjs/common';

import type { PhysicalStock, Warehouse } from '../../ewm';
import { DatabaseContext } from '../../shared/database/database-context';
import type { LocalDay } from '../../shared/time/local-time';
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

  async findOldestSnapshot(warehouseCode: string): Promise<Date | null> {
    const { _min: min } = await this.database.client.stockSnapshot.aggregate({
      where: { warehouseCode },
      _min: { takenAt: true },
    });
    return min.takenAt;
  }

  /** One statement, so a day has all of its totals or none. */
  async addDailyTotals(warehouseCode: string, days: readonly LocalDay[]): Promise<void> {
    const dates = days.map(({ date }) => date);
    const starts = days.map(({ startsAt }) => startsAt);
    const ends = days.map(({ endsAt }) => endsAt);

    await this.database.client.$executeRaw`
      INSERT INTO stock_daily_totals (
        warehouse_code, day, storage_type_code, product_code, unit, quantity, bin_count
      )
      SELECT
        stock.warehouse_code, days.day, coalesce(stock.storage_type_code, ''), stock.product_code,
        stock.unit, sum(stock.quantity),
        count(DISTINCT stock.bin_code) FILTER (WHERE stock.quantity > 0)
      FROM unnest(${dates}::date[], ${starts}::timestamptz[], ${ends}::timestamptz[])
        AS days (day, starts_at, ends_at)
      CROSS JOIN LATERAL (
        SELECT max(taken_at) AS taken_at
        FROM stock_snapshots
        WHERE warehouse_code = ${warehouseCode}
          AND taken_at >= days.starts_at
          AND taken_at < days.ends_at
      ) AS last
      JOIN stock_snapshots AS stock
        ON stock.warehouse_code = ${warehouseCode} AND stock.taken_at = last.taken_at
      WHERE NOT EXISTS (
        SELECT FROM stock_daily_totals AS done
        WHERE done.warehouse_code = ${warehouseCode} AND done.day = days.day
      )
      GROUP BY 1, 2, 3, 4, 5
      ON CONFLICT DO NOTHING`;
  }

  async removeDailyTotalsBefore(warehouseCode: string, date: string): Promise<void> {
    await this.database.client.stockDailyTotal.deleteMany({
      where: { warehouseCode, day: { lt: new Date(date) } },
    });
  }
}
