import { ApiProperty } from '@nestjs/swagger';

import { WAREHOUSE_TASK_TYPES, type WarehouseTaskType } from '../../ewm';
import type { CycleTime, CycleTimeOfType } from '../application/get-cycle-time.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import { KpiAnswerDto, TimeRangeDto } from './kpi-answer.dto';
import { BucketDto } from './throughput.dto';

export class CycleTimeOfTypeDto implements CycleTimeOfType {
  @ApiProperty({ enum: WAREHOUSE_TASK_TYPES, enumName: 'WarehouseTaskType' })
  type!: WarehouseTaskType;

  @ApiProperty({ type: 'integer', description: 'How many tasks it is made from.' })
  count!: number;

  @ApiProperty({ type: 'integer' })
  medianSeconds!: number;

  @ApiProperty({ type: 'integer', description: 'Nine out of ten tasks took no longer than this.' })
  p90Seconds!: number;
}

export class CycleTimeDayDto extends BucketDto {
  @ApiProperty({ type: [CycleTimeOfTypeDto], description: 'Only types with a confirmed task.' })
  byType!: CycleTimeOfTypeDto[];
}

export class CycleTimeDto extends KpiAnswerDto implements KpiAnswer<CycleTime> {
  @ApiProperty()
  range!: TimeRangeDto;

  @ApiProperty({ type: [CycleTimeOfTypeDto], description: 'Only types with a confirmed task.' })
  byType!: CycleTimeOfTypeDto[];

  @ApiProperty({ type: [CycleTimeDayDto] })
  days!: CycleTimeDayDto[];
}
