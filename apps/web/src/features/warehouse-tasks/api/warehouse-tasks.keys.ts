import type { Filters } from '@/features/filters';

import type { ThroughputQuery } from './use-throughput';

/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const warehouseTasksKeys = {
  all: ['warehouse-tasks'] as const,
  throughput: (query: ThroughputQuery) => [...warehouseTasksKeys.all, 'throughput', query] as const,
  taskAging: (query: Pick<Filters, 'warehouseCode'>) =>
    [...warehouseTasksKeys.all, 'task-aging', query] as const,
  cycleTime: (query: Filters) => [...warehouseTasksKeys.all, 'cycle-time', query] as const,
};
