import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

import type { TriggeredSync } from '../application/trigger-sync.use-case';
import { SYNC_ENTITIES, SYNC_MODES, type SyncEntity, type SyncMode } from '../domain/sync-run';

export class TriggerSyncDto {
  @ApiPropertyOptional({
    enum: SYNC_ENTITIES,
    enumName: 'SyncEntity',
    description: 'Everything, if left out.',
  })
  @IsOptional()
  @IsIn(SYNC_ENTITIES)
  entity?: SyncEntity;

  @ApiPropertyOptional({
    enum: SYNC_MODES,
    enumName: 'SyncMode',
    default: 'delta',
    description: 'Full reads everything, also what SAP does not list as changed.',
  })
  @IsIn(SYNC_MODES)
  mode: SyncMode = 'delta';
}

export class TriggeredSyncDto implements TriggeredSync {
  @ApiProperty({ enum: SYNC_ENTITIES, enumName: 'SyncEntity', isArray: true })
  queued!: SyncEntity[];

  @ApiProperty({
    enum: SYNC_ENTITIES,
    enumName: 'SyncEntity',
    isArray: true,
    description: 'Somebody asked for the same before, and it has not finished yet.',
  })
  alreadyQueued!: SyncEntity[];
}
