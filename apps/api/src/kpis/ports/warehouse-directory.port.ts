export abstract class WarehouseDirectory {
  /** Those that SAP still has, in alphabetical order. */
  abstract listCodes(): Promise<string[]>;
}
