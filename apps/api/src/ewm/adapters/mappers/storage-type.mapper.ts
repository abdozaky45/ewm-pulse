import { z } from 'zod';

import type { StorageType } from '../../domain/storage-type';

/** `WarehouseStorageType` in the API "Warehouse - Read". */
export const sapStorageType = z.object({ EWMWarehouse: z.string(), EWMStorageType: z.string() });

export function toStorageType(sap: z.infer<typeof sapStorageType>): StorageType {
  return { warehouseCode: sap.EWMWarehouse, storageTypeCode: sap.EWMStorageType };
}
