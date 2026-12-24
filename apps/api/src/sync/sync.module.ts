import { Module } from '@nestjs/common';

import { EwmModule } from '../ewm';
import { AppConfig } from '../shared/config/app-config';
import { BullMqQueue } from './adapters/bullmq.queue';
import { EntitySyncs } from './application/entity-syncs';
import { GetSyncStatusUseCase } from './application/get-sync-status.use-case';
import { ListSyncRunsUseCase } from './application/list-sync-runs.use-case';
import { RunSyncUseCase } from './application/run-sync.use-case';
import { SyncEntityUseCase } from './application/sync-entity.use-case';
import { SyncScheduler } from './application/sync-scheduler';
import { TriggerSyncUseCase } from './application/trigger-sync.use-case';
import { SyncController } from './controller/sync.controller';
import { PrismaRecordStores } from './persistence/prisma-record-stores';
import { PrismaSyncRunRepository } from './persistence/prisma-sync-run.repository';
import { PrismaWatermarkRepository } from './persistence/prisma-watermark.repository';
import { QueuePort } from './ports/queue.port';
import { RecordStores } from './ports/record-stores.port';
import { SyncRunRepository } from './ports/sync-run.repository.port';
import { WatermarkRepository } from './ports/watermark.repository.port';

@Module({
  imports: [EwmModule],
  controllers: [SyncController],
  providers: [
    EntitySyncs,
    GetSyncStatusUseCase,
    ListSyncRunsUseCase,
    RunSyncUseCase,
    SyncEntityUseCase,
    SyncScheduler,
    TriggerSyncUseCase,
    {
      provide: QueuePort,
      inject: [AppConfig],
      useFactory: ({ redisUrl }: AppConfig) => new BullMqQueue(redisUrl),
    },
    { provide: RecordStores, useClass: PrismaRecordStores },
    { provide: SyncRunRepository, useClass: PrismaSyncRunRepository },
    { provide: WatermarkRepository, useClass: PrismaWatermarkRepository },
  ],
})
export class SyncModule {}
