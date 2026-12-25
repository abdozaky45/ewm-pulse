import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { type Envelope, ok } from '../../shared/http/envelope';
import { ApiEnvelope, ApiErrors } from '../../shared/openapi/api-envelope.decorator';
import {
  type BinUtilization,
  GetBinUtilizationUseCase,
} from '../application/get-bin-utilization.use-case';
import { type CycleTime, GetCycleTimeUseCase } from '../application/get-cycle-time.use-case';
import { type Deliveries, GetDeliveriesUseCase } from '../application/get-deliveries.use-case';
import { GetOverviewUseCase, type Overview } from '../application/get-overview.use-case';
import { GetStockUseCase, type Stock } from '../application/get-stock.use-case';
import { GetTaskAgingUseCase, type TaskAging } from '../application/get-task-aging.use-case';
import { GetThroughputUseCase, type Throughput } from '../application/get-throughput.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import { BinUtilizationDto } from '../dto/bin-utilization.dto';
import { CycleTimeDto } from '../dto/cycle-time.dto';
import { DeliveriesDto } from '../dto/deliveries.dto';
import { KpiQueryDto } from '../dto/kpi-query.dto';
import { OverviewDto } from '../dto/overview.dto';
import { StockDto, StockQueryDto } from '../dto/stock.dto';
import { TaskAgingDto } from '../dto/task-aging.dto';
import { ThroughputDto, ThroughputQueryDto } from '../dto/throughput.dto';

/** What each number means is defined in `docs/kpis.md`. */
@ApiTags('KPIs')
@Controller('kpis')
export class KpisController {
  constructor(
    private readonly getOverview: GetOverviewUseCase,
    private readonly getThroughput: GetThroughputUseCase,
    private readonly getTaskAging: GetTaskAgingUseCase,
    private readonly getCycleTime: GetCycleTimeUseCase,
    private readonly getBinUtilization: GetBinUtilizationUseCase,
    private readonly getStock: GetStockUseCase,
    private readonly getDeliveries: GetDeliveriesUseCase,
  ) {}

  @Get('overview')
  @ApiOperation({ summary: 'How is the warehouse doing right now?' })
  @ApiEnvelope(OverviewDto)
  @ApiErrors(400, 404)
  async overview(@Query() query: KpiQueryDto): Promise<Envelope<KpiAnswer<Overview>>> {
    return ok(await this.getOverview.execute(query));
  }

  @Get('throughput')
  @ApiOperation({ summary: 'How much work gets done, and when? Confirmed tasks per hour or day' })
  @ApiEnvelope(ThroughputDto)
  @ApiErrors(400, 404)
  async throughput(@Query() query: ThroughputQueryDto): Promise<Envelope<KpiAnswer<Throughput>>> {
    return ok(await this.getThroughput.execute(query));
  }

  @Get('task-aging')
  @ApiOperation({ summary: 'Is work lying around? Open tasks by age. About now, not the range' })
  @ApiEnvelope(TaskAgingDto)
  @ApiErrors(400, 404)
  async taskAging(@Query() query: KpiQueryDto): Promise<Envelope<KpiAnswer<TaskAging>>> {
    return ok(await this.getTaskAging.execute(query));
  }

  @Get('cycle-time')
  @ApiOperation({ summary: 'How long do tasks take, from their creation to their confirmation?' })
  @ApiEnvelope(CycleTimeDto)
  @ApiErrors(400, 404)
  async cycleTime(@Query() query: KpiQueryDto): Promise<Envelope<KpiAnswer<CycleTime>>> {
    return ok(await this.getCycleTime.execute(query));
  }

  @Get('bin-utilization')
  @ApiOperation({ summary: 'How full is the warehouse? About now, not the range' })
  @ApiEnvelope(BinUtilizationDto)
  @ApiErrors(400, 404)
  async binUtilization(@Query() query: KpiQueryDto): Promise<Envelope<KpiAnswer<BinUtilization>>> {
    return ok(await this.getBinUtilization.execute(query));
  }

  @Get('stock')
  @ApiOperation({ summary: 'What do we have, where is it, and is it getting more or less?' })
  @ApiEnvelope(StockDto)
  @ApiErrors(400, 404)
  async stock(@Query() query: StockQueryDto): Promise<Envelope<KpiAnswer<Stock>>> {
    return ok(await this.getStock.execute(query));
  }

  @Get('deliveries')
  @ApiOperation({ summary: 'What still has to come in or go out, and what is late? About now' })
  @ApiEnvelope(DeliveriesDto)
  @ApiErrors(400, 404)
  async deliveries(@Query() query: KpiQueryDto): Promise<Envelope<KpiAnswer<Deliveries>>> {
    return ok(await this.getDeliveries.execute(query));
  }
}
