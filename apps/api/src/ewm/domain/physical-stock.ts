/** A quantity of one product in one place. */
export interface PhysicalStock {
  readonly warehouseCode: string;
  /** Unique, and made from SAP's own two keys: the handling unit or bin, and the stock item in it. */
  readonly stockKey: string;
  readonly productCode: string;
  readonly batchCode: string | null;
  /** For example unrestricted or blocked. Each SAP system defines its own codes. */
  readonly stockTypeCode: string;
  readonly quantity: number;
  readonly unit: string;
  readonly storageTypeCode: string | null;
  readonly storageSectionCode: string | null;
  readonly binCode: string | null;
  readonly handlingUnitCode: string | null;
  readonly isBlockedForInventory: boolean;
  readonly receivedAt: Date | null;
  /** A calendar day, such as `2026-03-31`. */
  readonly expiresOn: string | null;
}
