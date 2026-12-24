import type { Row, Service } from '../odata/entity.ts';
import type { Snapshot } from '../simulation/simulation.ts';
import type { Stock } from '../simulation/stock.ts';
import { DAY } from '../simulation/time.ts';
import { dateTime, guid, NO_TEXT } from './values.ts';

const UNRESTRICTED = 'F';

export function physicalStockService(snapshotsAt: (now: Date) => readonly Snapshot[]): Service {
  return {
    path: 'api_whse_physstockprod/srvd_a2x/sap/whsephysicalstockproducts/0001',
    entitySets: [
      {
        name: 'WarehousePhysicalStockProducts',
        key: ['ParentHandlingUnitUUID', 'StockItemUUID'],
        fields: {
          ParentHandlingUnitUUID: 'guid',
          StockItemUUID: 'guid',
          EWMWarehouse: 'string',
          Product: 'string',
          Batch: 'string',
          EWMStockType: 'string',
          EWMStockQuantityInBaseUnit: 'number',
          EWMStockQuantityBaseUnit: 'string',
          EWMStorageType: 'string',
          EWMStorageSection: 'string',
          EWMStorageBin: 'string',
          HandlingUnitNumber: 'string',
          EWMStockIsBlockedForInventory: 'boolean',
          EWMGoodsReceiptDateTime: 'dateTime',
          ShelfLifeExpirationDate: 'date',
        },
        rows: (now) =>
          snapshotsAt(now).flatMap(({ warehouse, stock, bins }) => {
            const counted = new Set(
              bins.filter((bin) => bin.isBeingCounted).map(({ place }) => place.bin),
            );
            return stock.map((item) => toStock(warehouse.code, item, counted.has(item.place.bin)));
          }),
      },
    ],
  };
}

function toStock(warehouse: string, stock: Stock, isBeingCounted: boolean): Row {
  const { place, product, handlingUnit, receivedAt } = stock;
  return {
    // Goods that are not on a handling unit belong to the bin itself.
    ParentHandlingUnitUUID: guid('parent', warehouse, handlingUnit ?? place.bin),
    StockItemUUID: guid('stock', warehouse, stock.key),
    EWMWarehouse: warehouse,
    Product: product.code,
    Batch: NO_TEXT,
    EWMStockType: UNRESTRICTED,
    EWMStockQuantityInBaseUnit: stock.quantity,
    EWMStockQuantityBaseUnit: 'PC',
    EWMStorageType: place.storageType,
    EWMStorageSection: place.section,
    EWMStorageBin: place.bin,
    HandlingUnitNumber: handlingUnit ?? NO_TEXT,
    EWMStockIsBlockedForInventory: isBeingCounted,
    EWMGoodsReceiptDateTime: dateTime(receivedAt),
    ShelfLifeExpirationDate:
      product.shelfLifeDays === undefined
        ? null
        : dateTime(receivedAt + product.shelfLifeDays * DAY).slice(0, 10),
  };
}
