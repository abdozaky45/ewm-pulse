import { ApiProperty } from '@nestjs/swagger';

import type { KpiAnswer } from '../application/kpi-answers';
import type { TasksByType, TaskTotals } from '../domain/tasks-by-type';
import type { TimeRange } from '../domain/time-range';

/** What every KPI says about itself. */
export class KpiAnswerDto implements KpiAnswer<object> {
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'The data is at least as recent as this. Null when some of it was never synced.',
  })
  asOf!: Date | null;

  @ApiProperty({ description: 'Whether the last sync is longer ago than it should be.' })
  stale!: boolean;

  @ApiProperty({
    example: 'Europe/Berlin',
    description: 'When a day begins, and what to show times in.',
  })
  timeZone!: string;
}

export class TimeRangeDto implements TimeRange {
  @ApiProperty({ type: String, format: 'date-time' })
  from!: Date;

  @ApiProperty({ type: String, format: 'date-time', description: 'Not part of it.' })
  to!: Date;

  @ApiProperty({ example: 'Europe/Berlin' })
  timeZone!: string;
}

export class TasksByTypeDto implements TasksByType {
  @ApiProperty({ type: 'integer' })
  putaway!: number;

  @ApiProperty({ type: 'integer' })
  picking!: number;

  @ApiProperty({ type: 'integer' })
  internalMovement!: number;

  @ApiProperty({ type: 'integer' })
  physicalInventory!: number;

  @ApiProperty({ type: 'integer' })
  postingChange!: number;

  @ApiProperty({ type: 'integer', description: 'With a code of SAP that we don’t know.' })
  unknown!: number;
}

export class TaskTotalsDto implements TaskTotals {
  @ApiProperty({ type: 'integer' })
  total!: number;

  @ApiProperty()
  byType!: TasksByTypeDto;
}
