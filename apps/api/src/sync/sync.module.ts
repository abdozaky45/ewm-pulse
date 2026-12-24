import { Module } from '@nestjs/common';

import { EwmModule } from '../ewm';
import { EntitySyncs } from './application/entity-syncs';
import { RunSyncUseCase } from './application/run-sync.use-case';
import { SyncEntityUseCase } from './application/sync-entity.use-case';
import { PrismaRecordStores } from './persistence/prisma-record-stores';
import { PrismaSyncRunRepository } from './persistence/prisma-sync-run.repository';
import { PrismaWatermarkRepository } from './persistence/prisma-watermark.repository';
import { RecordStores } from './ports/record-stores.port';
import { SyncRunRepository } from './ports/sync-run.repository.port';
import { WatermarkRepository } from './ports/watermark.repository.port';

@Module({
  imports: [EwmModule],
  providers: [
    EntitySyncs,
    RunSyncUseCase,
    SyncEntityUseCase,
    { provide: RecordStores, useClass: PrismaRecordStores },
    { provide: SyncRunRepository, useClass: PrismaSyncRunRepository },
    { provide: WatermarkRepository, useClass: PrismaWatermarkRepository },
  ],
})
export class SyncModule {}
