import { ApiProperty } from '@nestjs/swagger';

import type { EntitySyncStatus, SyncStatus } from '../application/get-sync-status.use-case';
import { SYNC_HEALTHS, type SyncFailure, type SyncHealth } from '../domain/sync-health';
import { SYNC_ENTITIES, type SyncEntity } from '../domain/sync-run';

export class SyncFailureDto implements SyncFailure {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'WH01',
    description: 'Null when it has to do with all warehouses.',
  })
  warehouseCode!: string | null;

  @ApiProperty({ example: 'SAP cannot be reached.' })
  error!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'SAP_UNREACHABLE',
    description: 'The same as a code. Null for a run from before there were codes.',
  })
  errorCode!: string | null;
}

export class EntitySyncStatusDto implements EntitySyncStatus {
  @ApiProperty({ enum: SYNC_ENTITIES, enumName: 'SyncEntity' })
  entity!: SyncEntity;

  @ApiProperty({
    enum: SYNC_HEALTHS,
    enumName: 'SyncHealth',
    description: 'Late means that nothing has failed, but that the last success is too long ago.',
  })
  health!: SyncHealth;

  @ApiProperty()
  isRunning!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'The data of every warehouse is at least as recent as this.',
  })
  lastSuccessAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastAttemptAt!: Date | null;

  @ApiProperty({ type: 'integer', nullable: true, description: 'Since the last success.' })
  lagSeconds!: number | null;

  @ApiProperty({ type: 'integer', description: 'How often it is synced.' })
  intervalSeconds!: number;

  @ApiProperty({ type: 'integer', description: 'Stored records that SAP still has.' })
  recordCount!: number;

  @ApiProperty({ type: [SyncFailureDto], description: 'What no later run has made up for.' })
  failures!: SyncFailureDto[];
}

export class SyncStatusDto implements SyncStatus {
  @ApiProperty({ description: 'Whether this API syncs in the background.' })
  isEnabled!: boolean;

  @ApiProperty({ description: 'Whether POST /sync/trigger is allowed.' })
  isManualTriggerEnabled!: boolean;

  @ApiProperty({ example: 'Europe/Berlin', description: 'What to show times in.' })
  timeZone!: string;

  @ApiProperty({ type: [EntitySyncStatusDto] })
  entities!: EntitySyncStatusDto[];
}
