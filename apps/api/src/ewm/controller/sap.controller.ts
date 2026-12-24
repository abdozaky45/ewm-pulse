import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { type Envelope, ok } from '../../shared/http/envelope';
import { ApiEnvelope } from '../../shared/openapi/api-envelope.decorator';
import { GetSapStatusUseCase } from '../application/get-sap-status.use-case';
import { SapStatusDto } from '../dto/sap-status.dto';

@ApiTags('SAP')
@Controller('sap')
export class SapController {
  constructor(private readonly getSapStatus: GetSapStatusUseCase) {}

  /** The only route that calls SAP while somebody waits, because that is what it is about. */
  @Get('status')
  @ApiOperation({ summary: 'Which SAP system is in use, and does it answer?' })
  @ApiEnvelope(SapStatusDto)
  async status(): Promise<Envelope<SapStatusDto>> {
    return ok(await this.getSapStatus.execute());
  }
}
