import { useQuery } from '@tanstack/react-query';

import { type Filters, toRangeQuery } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { warehouseTasksKeys } from './warehouse-tasks.keys';

/** `GET /api/v1/kpis/cycle-time` */
export function useCycleTime({ warehouseCode, range }: Filters) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: warehouseTasksKeys.cycleTime({ warehouseCode, range }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/cycle-time', {
        query: { warehouseCode, ...toRangeQuery(range) },
        signal,
      }),
  });
}
