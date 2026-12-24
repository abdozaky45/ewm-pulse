import { Module } from '@nestjs/common';

import { EwmModule } from '../ewm';
import { AppConfig } from '../shared/config/app-config';
import { BullMqQueue } from './adapters/bullmq.queue';
import { EntitySyncs } from './application/entity-syncs';
import { RunSyncUseCase } from './application/run-sync.use-case';
import { SyncEntityUseCase } from './application/sync-entity.use-case';
import { SyncScheduler } from './application/sync-scheduler';
import { PrismaRecordStores } from './persistence/prisma-record-stores';
import { PrismaSyncRunRepository } from './persistence/prisma-sync-run.repository';
import { PrismaWatermarkRepository } from './persistence/prisma-watermark.repository';
import { QueuePort } from './ports/queue.port';
import { RecordStores } from './ports/record-stores.port';
import { SyncRunRepository } from './ports/sync-run.repository.port';
import { WatermarkRepository } from './ports/watermark.repository.port';

@Module({
  imports: [EwmModule],
  providers: [
    EntitySyncs,
    RunSyncUseCase,
    SyncEntityUseCase,
    SyncScheduler,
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
