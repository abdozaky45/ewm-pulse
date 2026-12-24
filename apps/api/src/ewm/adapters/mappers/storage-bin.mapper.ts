import { z } from 'zod';

import type { StorageBin } from '../../domain/storage-bin';
import { dateOrNull, sapDateTime, textOrNull } from './sap-values';

/** `WarehouseStorageBin` in the API "Warehouse Storage Bin". */
export const sapStorageBin = z.object({
  EWMWarehouse: z.string(),
  EWMStorageBin: z.string(),
  EWMStorageType: z.string(),
  EWMStorageSection: z.string(),
  EWMStorageBinIsEmpty: z.boolean(),
  EWMStorageBinIsFull: z.boolean(),
  EWMStorBinIsBlockedForPutaway: z.boolean(),
  EWMStorBinIsBlockedForRemoval: z.boolean(),
  EWMStorBinIsBlockedDueToPInv: z.boolean(),
  WeightUnit: z.string(),
  EWMStorageBinUsedWeight: z.number(),
  EWMStorageBinMaximumWeight: z.number(),
  EWMStorageBinLastMvtDateTime: sapDateTime.nullable(),
  EWMStorageBinLastChgDateTime: sapDateTime.nullable(),
});

export function toStorageBin(sap: z.infer<typeof sapStorageBin>): StorageBin {
  return {
    warehouseCode: sap.EWMWarehouse,
    binCode: sap.EWMStorageBin,
    storageTypeCode: sap.EWMStorageType,
    storageSectionCode: textOrNull(sap.EWMStorageSection),
    isEmpty: sap.EWMStorageBinIsEmpty,
    isFull: sap.EWMStorageBinIsFull,
    isBlockedForPutaway: sap.EWMStorBinIsBlockedForPutaway,
    isBlockedForRemoval: sap.EWMStorBinIsBlockedForRemoval,
    isBlockedForInventory: sap.EWMStorBinIsBlockedDueToPInv,
    weightUnit: textOrNull(sap.WeightUnit),
    usedWeight: sap.EWMStorageBinUsedWeight,
    // SAP has no limit when the limit is zero.
    maxWeight: sap.EWMStorageBinMaximumWeight === 0 ? null : sap.EWMStorageBinMaximumWeight,
    lastMovementAt: dateOrNull(sap.EWMStorageBinLastMvtDateTime),
    changedAt: dateOrNull(sap.EWMStorageBinLastChgDateTime),
  };
}
