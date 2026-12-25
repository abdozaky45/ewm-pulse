import { ApiProperty } from '@nestjs/swagger';

import type { Warehouse } from '../application/list-warehouses.use-case';

export class WarehouseDto implements Warehouse {
  @ApiProperty({ example: 'WH01' })
  warehouseCode!: string;
}
