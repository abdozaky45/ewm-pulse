import { ApiProperty } from '@nestjs/swagger';

import type { Deliveries } from '../application/get-deliveries.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import type { OpenDeliveries, OpenDeliveryStatus, OverdueGroup } from '../domain/open-deliveries';
import { KpiAnswerDto } from './kpi-answer.dto';

export class OverdueGroupDto implements OverdueGroup {
  @ApiProperty({ type: 'integer', example: 1 })
  fromDays!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 3,
    description: 'Not part of it. Null for the last group, which has no end.',
  })
  toDays!: number | null;

  @ApiProperty({ type: 'integer' })
  count!: number;
}

export class OpenDeliveriesByStatusDto implements Record<OpenDeliveryStatus, number> {
  @ApiProperty({ type: 'integer' })
  notStarted!: number;

  @ApiProperty({ type: 'integer' })
  partial!: number;

  @ApiProperty({ type: 'integer', description: 'With a code of SAP that we don’t know.' })
  unknown!: number;
}

export class OpenDeliveriesDto implements OpenDeliveries {
  @ApiProperty({ type: 'integer' })
  open!: number;

  @ApiProperty()
  byStatus!: OpenDeliveriesByStatusDto;

  @ApiProperty({ type: 'integer', description: 'Open deliveries that nobody has planned.' })
  withoutDate!: number;

  @ApiProperty({ type: 'integer' })
  notDue!: number;

  @ApiProperty({ type: 'integer', description: 'Due at a time that has passed.' })
  overdue!: number;

  @ApiProperty({ type: [OverdueGroupDto], description: 'The overdue ones, by how long.' })
  overdueByDays!: OverdueGroupDto[];
}

export class DeliveriesDto extends KpiAnswerDto implements KpiAnswer<Deliveries> {
  @ApiProperty({ description: 'Due when they should arrive.' })
  inbound!: OpenDeliveriesDto;

  @ApiProperty({ description: 'Due when they should leave: the planned goods issue.' })
  outbound!: OpenDeliveriesDto;
}
