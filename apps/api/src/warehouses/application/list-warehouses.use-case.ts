import { Injectable } from '@nestjs/common';

import { WarehouseDirectory } from '../ports/warehouse-directory.port';

export interface Warehouse {
  readonly warehouseCode: string;
}

/** What somebody can choose from. SAP has no names for warehouses in this API, only codes. */
@Injectable()
export class ListWarehousesUseCase {
  constructor(private readonly directory: WarehouseDirectory) {}

  async execute(): Promise<Warehouse[]> {
    const codes = await this.directory.listCodes();
    return codes.map((warehouseCode) => ({ warehouseCode }));
  }
}
