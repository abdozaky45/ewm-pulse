import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { type Envelope, ok, paginated } from '../../shared/http/envelope';
import { ApiEnvelope, ApiErrors } from '../../shared/openapi/api-envelope.decorator';
import { GetSyncStatusUseCase, type SyncStatus } from '../application/get-sync-status.use-case';
import { ListSyncRunsUseCase } from '../application/list-sync-runs.use-case';
import { type TriggeredSync, TriggerSyncUseCase } from '../application/trigger-sync.use-case';
import type { SyncRun } from '../domain/sync-run';
import { SyncRunDto, SyncRunQueryDto } from '../dto/sync-run.dto';
import { SyncStatusDto } from '../dto/sync-status.dto';
import { TriggeredSyncDto, TriggerSyncDto } from '../dto/trigger-sync.dto';

@ApiTags('Sync')
@Controller('sync')
export class SyncController {
  constructor(
    private readonly getStatus: GetSyncStatusUseCase,
    private readonly listRuns: ListSyncRunsUseCase,
    private readonly triggerSync: TriggerSyncUseCase,
  ) {}

  @Get('status')
  @ApiOperation({ summary: 'How recent is our copy of the SAP data?' })
  @ApiEnvelope(SyncStatusDto)
  async status(): Promise<Envelope<SyncStatus>> {
    return ok(await this.getStatus.execute());
  }

  @Get('runs')
  @ApiOperation({ summary: 'List the runs of the last 30 days, the latest first' })
  @ApiEnvelope(SyncRunDto, { paginated: true })
  @ApiErrors(400)
  async runs(@Query() query: SyncRunQueryDto): Promise<Envelope<readonly SyncRun[]>> {
    const { runs, totalItems } = await this.listRuns.execute(query);
    return paginated(runs, { page: query.page, pageSize: query.pageSize, totalItems });
  }

  @Post('trigger')
  @ApiOperation({ summary: 'Sync now, without waiting for the result' })
  @ApiEnvelope(TriggeredSyncDto)
  @ApiErrors(400, 403, 503)
  async trigger(@Body() command: TriggerSyncDto): Promise<Envelope<TriggeredSync>> {
    return ok(await this.triggerSync.execute(command));
  }
}
