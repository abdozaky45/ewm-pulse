/** An area of a warehouse with one way of storing. The EWM APIs know nothing about it but its code. */
export interface StorageType {
  readonly warehouseCode: string;
  readonly storageTypeCode: string;
}
