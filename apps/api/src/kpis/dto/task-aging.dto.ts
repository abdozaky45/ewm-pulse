import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import type { TaskAging, TasksInAgeGroup } from '../application/get-task-aging.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import { KpiAnswerDto, TaskTotalsDto } from './kpi-answer.dto';

export class TasksInAgeGroupDto extends TaskTotalsDto implements TasksInAgeGroup {
  @ApiProperty({ type: 'integer', example: 1 })
  fromHours!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 4,
    description: 'Not part of it. Null for the last group, which has no end.',
  })
  toHours!: number | null;
}

export class TaskAgingDto
  extends IntersectionType(KpiAnswerDto, TaskTotalsDto)
  implements KpiAnswer<TaskAging>
{
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  oldestCreatedAt!: Date | null;

  @ApiProperty({ type: [TasksInAgeGroupDto], description: 'The youngest first.' })
  groups!: TasksInAgeGroupDto[];
}
