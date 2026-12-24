/** The smallest place in a warehouse that has an address. */
export interface StorageBin {
  readonly warehouseCode: string;
  readonly binCode: string;
  readonly storageTypeCode: string;
  readonly storageSectionCode: string | null;
  readonly isEmpty: boolean;
  readonly isFull: boolean;
  readonly isBlockedForPutaway: boolean;
  readonly isBlockedForRemoval: boolean;
  /** Being counted, or waiting for it. */
  readonly isBlockedForInventory: boolean;
  readonly weightUnit: string | null;
  readonly usedWeight: number;
  /** `null` when nobody maintained a limit. */
  readonly maxWeight: number | null;
  readonly lastMovementAt: Date | null;
  /** When the bin itself was changed. Whether stock movements count is not known. */
  readonly changedAt: Date | null;
}
