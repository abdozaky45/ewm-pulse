import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { type Envelope, ok } from '../../shared/http/envelope';
import { ApiEnvelope, ApiErrors } from '../../shared/openapi/api-envelope.decorator';
import { CheckReadinessUseCase } from '../application/check-readiness.use-case';
import { LivenessDto } from '../dto/liveness.dto';
import { ReadinessDto } from '../dto/readiness.dto';

/** Outside `/api/v1`: infrastructure calls these routes, whatever version the API has. */
@ApiTags('Health')
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(private readonly checkReadiness: CheckReadinessUseCase) {}

  /** Checks nothing else: a database outage is no reason to restart this process. */
  @Get('live')
  @ApiOperation({ summary: 'Is the process running?' })
  @ApiEnvelope(LivenessDto)
  live(): Envelope<LivenessDto> {
    return ok({ status: 'up' });
  }

  @Get('ready')
  @ApiOperation({ summary: 'Can the API serve requests? Checks PostgreSQL and Redis.' })
  @ApiEnvelope(ReadinessDto)
  @ApiErrors(503)
  async ready(): Promise<Envelope<ReadinessDto>> {
    return ok(await this.checkReadiness.execute());
  }
}
