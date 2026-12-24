import { z } from 'zod';

import type { PhysicalStock } from '../../domain/physical-stock';
import { dateOrNull, sapDateTime, textOrNull } from './sap-values';

/** `WarehousePhysicalStockProducts` in the API "Warehouse Physical Stock by Product". */
export const sapPhysicalStock = z.object({
  ParentHandlingUnitUUID: z.string(),
  StockItemUUID: z.string(),
  EWMWarehouse: z.string(),
  Product: z.string(),
  Batch: z.string(),
  EWMStockType: z.string(),
  EWMStockQuantityInBaseUnit: z.number(),
  EWMStockQuantityBaseUnit: z.string(),
  EWMStorageType: z.string(),
  EWMStorageSection: z.string(),
  EWMStorageBin: z.string(),
  HandlingUnitNumber: z.string(),
  EWMStockIsBlockedForInventory: z.boolean(),
  EWMGoodsReceiptDateTime: sapDateTime.nullable(),
  ShelfLifeExpirationDate: z.iso.date().nullable(),
});

export function toPhysicalStock(sap: z.infer<typeof sapPhysicalStock>): PhysicalStock {
  return {
    warehouseCode: sap.EWMWarehouse,
    stockKey: `${sap.ParentHandlingUnitUUID}:${sap.StockItemUUID}`,
    productCode: sap.Product,
    batchCode: textOrNull(sap.Batch),
    stockTypeCode: sap.EWMStockType,
    quantity: sap.EWMStockQuantityInBaseUnit,
    unit: sap.EWMStockQuantityBaseUnit,
    storageTypeCode: textOrNull(sap.EWMStorageType),
    storageSectionCode: textOrNull(sap.EWMStorageSection),
    binCode: textOrNull(sap.EWMStorageBin),
    handlingUnitCode: textOrNull(sap.HandlingUnitNumber),
    isBlockedForInventory: sap.EWMStockIsBlockedForInventory,
    receivedAt: dateOrNull(sap.EWMGoodsReceiptDateTime),
    expiresOn: sap.ShelfLifeExpirationDate,
  };
}
