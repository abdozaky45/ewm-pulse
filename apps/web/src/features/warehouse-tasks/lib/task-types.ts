import type { Schemas } from '@ewm-pulse/contracts';

import type { ChartSeries } from '@/shared/charts/chart-series';

type TaskType = keyof Schemas['TasksByTypeDto'];

/** Always in this order and in these colours, whichever types a chart has. */
const TASK_TYPES = [
  { key: 'putaway', label: 'Putaway', color: 1 },
  { key: 'picking', label: 'Picking', color: 2 },
  { key: 'internalMovement', label: 'Internal movement', color: 3 },
  { key: 'physicalInventory', label: 'Physical inventory', color: 4 },
  { key: 'postingChange', label: 'Posting change', color: 5 },
  { key: 'unknown', label: 'Unknown type', color: 'none' },
] as const satisfies readonly ChartSeries<Record<TaskType, number>>[];

export type TaskTypeSeries = (typeof TASK_TYPES)[number];

/** The types that a chart shows. One without any task would only be a name in the legend. */
export function taskTypesWith(hasTasks: (type: TaskType) => boolean): readonly TaskTypeSeries[] {
  return TASK_TYPES.filter(({ key }) => hasTasks(key));
}

export function labelOfTaskType(type: TaskType): string {
  return TASK_TYPES.find(({ key }) => key === type)?.label ?? type;
}
