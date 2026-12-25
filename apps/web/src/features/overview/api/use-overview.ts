import { useQuery } from '@tanstack/react-query';

import { type Filters, toRangeQuery } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { overviewKeys } from './overview.keys';

/** `GET /api/v1/kpis/overview`. Only the canceled tasks are about the range. */
export function useOverview({ warehouseCode, range }: Filters) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: overviewKeys.overview({ warehouseCode, range }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/overview', {
        query: { warehouseCode, ...toRangeQuery(range) },
        signal,
      }),
  });
}
