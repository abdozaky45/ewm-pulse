import { useQuery } from '@tanstack/react-query';

import { type Filters, toRangeQuery } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { stockKeys } from './stock.keys';

/** `GET /api/v1/kpis/stock`. Only the trend is about the range, everything else is about now. */
export function useStock({ warehouseCode, range }: Filters) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: stockKeys.stock({ warehouseCode, range }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/stock', {
        query: { warehouseCode, ...toRangeQuery(range) },
        signal,
      }),
  });
}
