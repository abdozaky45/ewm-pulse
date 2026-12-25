import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { type Envelope, ok } from '../../shared/http/envelope';
import { ApiEnvelope } from '../../shared/openapi/api-envelope.decorator';
import { ListWarehousesUseCase, type Warehouse } from '../application/list-warehouses.use-case';
import { WarehouseDto } from '../dto/warehouse.dto';

@ApiTags('Warehouses')
@Controller('warehouses')
export class WarehousesController {
  constructor(private readonly listWarehouses: ListWarehousesUseCase) {}

  @Get()
  @ApiOperation({ summary: 'List all warehouses that SAP still has' })
  @ApiEnvelope(WarehouseDto, { list: true })
  async list(): Promise<Envelope<Warehouse[]>> {
    return ok(await this.listWarehouses.execute());
  }
}
