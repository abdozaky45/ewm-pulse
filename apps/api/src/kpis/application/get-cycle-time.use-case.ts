import { Injectable } from '@nestjs/common';

import type { WarehouseTaskType } from '../../ewm';
import { type Bucket, bucketsOf } from '../domain/buckets';
import type { TimeRange } from '../domain/time-range';
import { type CycleTimes, TaskFigures } from '../ports/task-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery } from './kpi-answers';

/** Of the tasks of one type that were confirmed in some time. */
export interface CycleTimeOfType {
  readonly type: WarehouseTaskType;
  /** How many tasks it is made from. */
  readonly count: number;
  readonly medianSeconds: number;
  readonly p90Seconds: number;
}

export interface CycleTime {
  readonly range: TimeRange;
  /** A type without a confirmed task is not there. */
  readonly byType: readonly CycleTimeOfType[];
  readonly days: readonly (Bucket & { readonly byType: readonly CycleTimeOfType[] })[];
}

/** How long does it take from the need for a movement until it's done? */
@Injectable()
export class GetCycleTimeUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly tasks: TaskFigures,
  ) {}

  execute(query: KpiQuery): Promise<KpiAnswer<CycleTime>> {
    return this.answers.answer(
      { name: 'cycle-time', entities: ['warehouseTasks'] },
      query,
      async ({ warehouseCodes, range }) => {
        const days = bucketsOf(range, 'day');
        const times = await this.tasks.measureCycleTimes(warehouseCodes, days);
        return {
          range,
          byType: ofBucket(times, null),
          days: days.map((day, index) => ({ ...day, byType: ofBucket(times, index) })),
        };
      },
    );
  }
}

function ofBucket(times: readonly CycleTimes[], wanted: number | null): CycleTimeOfType[] {
  return times
    .filter(({ bucket }) => bucket === wanted)
    .map(({ type, count, medianSeconds, p90Seconds }) => ({
      type,
      count,
      medianSeconds: Math.round(medianSeconds),
      p90Seconds: Math.round(p90Seconds),
    }));
}
