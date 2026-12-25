import { Module } from '@nestjs/common';

import { SyncModule } from '../sync';
import { RedisKpiCache } from './adapters/redis-kpi.cache';
import { GetBinUtilizationUseCase } from './application/get-bin-utilization.use-case';
import { GetCycleTimeUseCase } from './application/get-cycle-time.use-case';
import { GetDeliveriesUseCase } from './application/get-deliveries.use-case';
import { GetOverviewUseCase } from './application/get-overview.use-case';
import { GetStockUseCase } from './application/get-stock.use-case';
import { GetTaskAgingUseCase } from './application/get-task-aging.use-case';
import { GetThroughputUseCase } from './application/get-throughput.use-case';
import { KpiAnswers } from './application/kpi-answers';
import { KpisController } from './controller/kpis.controller';
import { PrismaDeliveryFigures } from './persistence/prisma-delivery.figures';
import { PrismaStorageFigures } from './persistence/prisma-storage.figures';
import { PrismaTaskFigures } from './persistence/prisma-task.figures';
import { PrismaWarehouseDirectory } from './persistence/prisma-warehouse.directory';
import { DeliveryFigures } from './ports/delivery-figures.port';
import { KpiCache } from './ports/kpi-cache.port';
import { StorageFigures } from './ports/storage-figures.port';
import { TaskFigures } from './ports/task-figures.port';
import { WarehouseDirectory } from './ports/warehouse-directory.port';

@Module({
  imports: [SyncModule],
  controllers: [KpisController],
  providers: [
    GetBinUtilizationUseCase,
    GetCycleTimeUseCase,
    GetDeliveriesUseCase,
    GetOverviewUseCase,
    GetStockUseCase,
    GetTaskAgingUseCase,
    GetThroughputUseCase,
    KpiAnswers,
    { provide: DeliveryFigures, useClass: PrismaDeliveryFigures },
    { provide: KpiCache, useClass: RedisKpiCache },
    { provide: StorageFigures, useClass: PrismaStorageFigures },
    { provide: TaskFigures, useClass: PrismaTaskFigures },
    { provide: WarehouseDirectory, useClass: PrismaWarehouseDirectory },
  ],
})
export class KpisModule {}
