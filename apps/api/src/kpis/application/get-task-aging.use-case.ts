import { Injectable } from '@nestjs/common';

import { ageGroupsOf, TASK_AGE_LIMITS } from '../domain/age-groups';
import { type TaskTotals, totalsOf } from '../domain/tasks-by-type';
import { TaskFigures } from '../ports/task-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery } from './kpi-answers';

export interface TasksInAgeGroup extends TaskTotals {
  readonly fromHours: number;
  /** Not part of it. `null` for the last group, which has no end. */
  readonly toHours: number | null;
}

export interface TaskAging extends TaskTotals {
  readonly oldestCreatedAt: Date | null;
  readonly groups: readonly TasksInAgeGroup[];
}

/** Is work lying around, and for how long? */
@Injectable()
export class GetTaskAgingUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly tasks: TaskFigures,
  ) {}

  execute(query: KpiQuery): Promise<KpiAnswer<TaskAging>> {
    return this.answers.answer(
      { name: 'task-aging', entities: ['warehouseTasks'] },
      query,
      async ({ warehouseCodes, now }) => {
        const counts = await this.tasks.countOpenTasksByAge(warehouseCodes, now, TASK_AGE_LIMITS);
        const oldest = Math.min(...counts.map(({ oldestCreatedAt }) => oldestCreatedAt.getTime()));
        return {
          ...totalsOf(counts),
          oldestCreatedAt: counts.length > 0 ? new Date(oldest) : null,
          groups: ageGroupsOf(TASK_AGE_LIMITS).map(({ from, to }, index) => ({
            fromHours: from,
            toHours: to,
            ...totalsOf(counts.filter(({ group }) => group === index)),
          })),
        };
      },
    );
  }
}
