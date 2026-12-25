import { ApiProperty, ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

import type { Throughput, ThroughputQuery } from '../application/get-throughput.use-case';
import type { KpiAnswer } from '../application/kpi-answers';
import { type Bucket, BUCKET_SIZES, type BucketSize } from '../domain/buckets';
import { KpiAnswerDto, TaskTotalsDto, TimeRangeDto } from './kpi-answer.dto';
import { KpiQueryDto } from './kpi-query.dto';

export class ThroughputQueryDto extends KpiQueryDto implements ThroughputQuery {
  @ApiPropertyOptional({
    enum: BUCKET_SIZES,
    enumName: 'BucketSize',
    description:
      'Hours are possible for up to 14 days. Without it, hours for up to two days, and days for more.',
  })
  @IsOptional()
  @IsIn(BUCKET_SIZES)
  bucket?: BucketSize;
}

export class BucketDto implements Bucket {
  @ApiProperty({ type: String, format: 'date-time' })
  startsAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', description: 'Not part of it.' })
  endsAt!: Date;
}

export class ThroughputBucketDto extends IntersectionType(BucketDto, TaskTotalsDto) {
  @ApiProperty({ description: 'False for the hour or day that goes on, whose numbers still grow.' })
  isFinal!: boolean;
}

export class ThroughputDto
  extends IntersectionType(KpiAnswerDto, TaskTotalsDto)
  implements KpiAnswer<Throughput>
{
  @ApiProperty()
  range!: TimeRangeDto;

  @ApiProperty({ enum: BUCKET_SIZES, enumName: 'BucketSize' })
  bucket!: BucketSize;

  @ApiProperty({
    type: [ThroughputBucketDto],
    description:
      'All of them, also those without a task. The range can cut the first and the last.',
  })
  buckets!: ThroughputBucketDto[];
}
