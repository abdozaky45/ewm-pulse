import { useQuery } from '@tanstack/react-query';

import type { Filters } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { warehouseTasksKeys } from './warehouse-tasks.keys';

/** `GET /api/v1/kpis/task-aging`. It is about now, whatever range the user has chosen. */
export function useTaskAging({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: warehouseTasksKeys.taskAging({ warehouseCode }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/task-aging', { query: { warehouseCode }, signal }),
  });
}
