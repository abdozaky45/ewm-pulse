import { z } from 'zod';

import type { Warehouse } from '../../domain/warehouse';

/** `Warehouse` in the API "Warehouse - Read". */
export const sapWarehouse = z.object({ EWMWarehouse: z.string() });

export function toWarehouse(sap: z.infer<typeof sapWarehouse>): Warehouse {
  return { warehouseCode: sap.EWMWarehouse };
}
