import type { Schemas } from '@ewm-pulse/contracts';

import { t } from '@/shared/i18n';

type TaskType = keyof Schemas['TasksByTypeDto'];

/** Always in this order and in these colours, whichever types a chart has. */
const TASK_TYPES = [
  { key: 'putaway', color: 1 },
  { key: 'picking', color: 2 },
  { key: 'internalMovement', color: 3 },
  { key: 'physicalInventory', color: 4 },
  { key: 'postingChange', color: 5 },
  { key: 'unknown', color: 'none' },
] as const;

/** The types that a chart shows. One without any task would only be a name in the legend. */
export function taskTypesWith(hasTasks: (type: TaskType) => boolean) {
  return TASK_TYPES.filter(({ key }) => hasTasks(key)).map(({ key, color }) => ({
    key,
    color,
    label: t(`taskType.${key}`),
  }));
}
