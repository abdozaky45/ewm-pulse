import { ApiProperty, IntersectionType } from '@nestjs/swagger';

import type {
  BinUtilization,
  StorageTypeUtilization,
} from '../application/get-bin-utilization.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import type { Utilization } from '../domain/bin-utilization';
import { KpiAnswerDto } from './kpi-answer.dto';

export class UtilizationDto implements Utilization {
  @ApiProperty({ type: 'integer', description: 'Bins with stock in them.' })
  occupiedBins!: number;

  @ApiProperty({ type: 'integer' })
  totalBins!: number;

  @ApiProperty({ type: Number, nullable: true, example: 71.4, description: 'Null without bins.' })
  percent!: number | null;
}

export class StorageTypeUtilizationDto extends UtilizationDto implements StorageTypeUtilization {
  @ApiProperty({ example: 'WH01' })
  warehouseCode!: string;

  @ApiProperty({ example: '0010', description: 'Another warehouse can have the same code.' })
  storageTypeCode!: string;
}

export class BinUtilizationDto
  extends IntersectionType(KpiAnswerDto, UtilizationDto)
  implements KpiAnswer<BinUtilization>
{
  @ApiProperty({ type: [StorageTypeUtilizationDto] })
  byStorageType!: StorageTypeUtilizationDto[];
}
