import { ApiProperty } from '@nestjs/swagger';

import type {
  CanceledTasks,
  OpenDeliveriesSummary,
  Overview,
  ThroughputComparison,
} from '../application/get-overview.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import { UtilizationDto } from './bin-utilization.dto';
import { KpiAnswerDto, TaskTotalsDto, TimeRangeDto } from './kpi-answer.dto';

export class ThroughputComparisonDto implements ThroughputComparison {
  @ApiProperty({ type: 'integer', description: 'Confirmed tasks.' })
  last24Hours!: number;

  @ApiProperty({ type: 'integer' })
  previous24Hours!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: -12.5,
    description: 'Null when nothing was done in the previous 24 hours.',
  })
  changePercent!: number | null;
}

export class OpenWarehouseOrdersDto implements Record<
  keyof Overview['openWarehouseOrders'],
  number
> {
  @ApiProperty({ type: 'integer' })
  total!: number;

  @ApiProperty({ type: 'integer', description: 'Nobody has begun.' })
  open!: number;

  @ApiProperty({ type: 'integer' })
  inProcess!: number;

  @ApiProperty({ type: 'integer', description: 'With a code of SAP that we don’t know.' })
  unknown!: number;
}

export class OpenDeliveriesSummaryDto implements OpenDeliveriesSummary {
  @ApiProperty({ type: 'integer' })
  open!: number;

  @ApiProperty({ type: 'integer', description: 'Due at a time that has passed.' })
  overdue!: number;
}

export class OpenDeliveriesByDirectionDto {
  @ApiProperty({ description: 'Due when they should arrive.' })
  inbound!: OpenDeliveriesSummaryDto;

  @ApiProperty({ description: 'Due when they should leave: the planned goods issue.' })
  outbound!: OpenDeliveriesSummaryDto;
}

export class CanceledTasksDto implements CanceledTasks {
  @ApiProperty({ type: 'integer' })
  canceled!: number;

  @ApiProperty({ type: 'integer' })
  confirmed!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4.8,
    description: 'Of all tasks that were finished. Null when there were none.',
  })
  percent!: number | null;
}

export class OverviewDto extends KpiAnswerDto implements KpiAnswer<Overview> {
  @ApiProperty({ description: 'Of the canceled tasks. Everything else has a time of its own.' })
  range!: TimeRangeDto;

  @ApiProperty()
  openTasks!: TaskTotalsDto;

  @ApiProperty({ type: 'integer', description: 'Since midnight in the time zone of the range.' })
  tasksConfirmedToday!: number;

  @ApiProperty()
  throughput!: ThroughputComparisonDto;

  @ApiProperty()
  openWarehouseOrders!: OpenWarehouseOrdersDto;

  @ApiProperty()
  binUtilization!: UtilizationDto;

  @ApiProperty()
  openDeliveries!: OpenDeliveriesByDirectionDto;

  @ApiProperty({ description: 'In the range.' })
  canceledTasks!: CanceledTasksDto;
}
