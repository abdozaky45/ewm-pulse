import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

import { PaginationQueryDto } from '../../shared/http/pagination.query';
import {
  SYNC_ENTITIES,
  SYNC_MODES,
  SYNC_RUN_STATUSES,
  type SyncCounts,
  type SyncEntity,
  type SyncMode,
  type SyncRun,
  type SyncRunStatus,
} from '../domain/sync-run';

export class SyncRunQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SYNC_ENTITIES, enumName: 'SyncEntity' })
  @IsOptional()
  @IsIn(SYNC_ENTITIES)
  entity?: SyncEntity;

  @ApiPropertyOptional({ enum: SYNC_RUN_STATUSES, enumName: 'SyncRunStatus' })
  @IsOptional()
  @IsIn(SYNC_RUN_STATUSES)
  status?: SyncRunStatus;
}

export class SyncCountsDto implements SyncCounts {
  @ApiProperty({ type: 'integer', description: 'Received from SAP.' })
  fetched!: number;

  @ApiProperty({ type: 'integer', description: 'Written, because they were new or had changed.' })
  stored!: number;

  @ApiProperty({ type: 'integer', description: 'Received, but the same as before.' })
  skipped!: number;

  @ApiProperty({ type: 'integer', description: 'Marked as deleted, because SAP has them no more.' })
  deleted!: number;
}

export class SyncRunDto implements SyncRun {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'mock', description: 'The value of SAP_ADAPTER at that time.' })
  adapter!: string;

  @ApiProperty({ enum: SYNC_ENTITIES, enumName: 'SyncEntity' })
  entity!: SyncEntity;

  @ApiProperty({ enum: SYNC_MODES, enumName: 'SyncMode' })
  mode!: SyncMode;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'WH01',
    description: 'Null for the list of warehouses, and when it was not known which ones there are.',
  })
  warehouseCode!: string | null;

  @ApiProperty({ enum: SYNC_RUN_STATUSES, enumName: 'SyncRunStatus' })
  status!: SyncRunStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  startedAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  finishedAt!: Date | null;

  @ApiProperty({ type: 'integer', nullable: true })
  durationMs!: number | null;

  @ApiProperty({ type: String, nullable: true, description: 'Why it failed.' })
  error!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'SAP_UNREACHABLE',
    description: 'The same as a code. Also null for a run from before there were codes.',
  })
  errorCode!: string | null;

  @ApiProperty()
  counts!: SyncCountsDto;
}
