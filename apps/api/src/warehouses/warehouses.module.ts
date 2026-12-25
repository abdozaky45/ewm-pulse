import { Module } from '@nestjs/common';

import { ListWarehousesUseCase } from './application/list-warehouses.use-case';
import { WarehousesController } from './controller/warehouses.controller';
import { PrismaWarehouseDirectory } from './persistence/prisma-warehouse.directory';
import { WarehouseDirectory } from './ports/warehouse-directory.port';

@Module({
  controllers: [WarehousesController],
  providers: [
    ListWarehousesUseCase,
    { provide: WarehouseDirectory, useClass: PrismaWarehouseDirectory },
  ],
  exports: [WarehouseDirectory],
})
export class WarehousesModule {}
