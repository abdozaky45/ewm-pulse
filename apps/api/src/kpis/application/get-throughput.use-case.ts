import { Injectable } from '@nestjs/common';

import { type Bucket, bucketsOf, type BucketSize, chooseBucketSize } from '../domain/buckets';
import { type TaskTotals, totalsOf } from '../domain/tasks-by-type';
import type { TimeRange } from '../domain/time-range';
import { TaskFigures } from '../ports/task-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery } from './kpi-answers';

export interface ThroughputQuery extends KpiQuery {
  readonly bucket?: BucketSize | undefined;
}

export interface Throughput extends TaskTotals {
  readonly range: TimeRange;
  readonly bucket: BucketSize;
  readonly buckets: readonly (Bucket & TaskTotals & { readonly isFinal: boolean })[];
}

/** How much work gets done, and when? */
@Injectable()
export class GetThroughputUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly tasks: TaskFigures,
  ) {}

  execute({ bucket, ...query }: ThroughputQuery): Promise<KpiAnswer<Throughput>> {
    return this.answers.answer(
      {
        name: 'throughput',
        entities: ['warehouseTasks'],
        options: { bucket },
        checkRange: (range) => chooseBucketSize(range, bucket),
      },
      query,
      async ({ warehouseCodes, range, now }) => {
        const size = chooseBucketSize(range, bucket);
        const buckets = bucketsOf(range, size);
        const counts = await this.tasks.countConfirmedTasks(warehouseCodes, buckets);
        return {
          range,
          bucket: size,
          ...totalsOf(counts),
          buckets: buckets.map((it, index) => ({
            ...it,
            ...totalsOf(counts.filter((count) => count.bucket === index)),
            // A range never goes beyond now, so what ends now goes on.
            isFinal: it.endsAt < now,
          })),
        };
      },
    );
  }
}
