import { useQuery } from '@tanstack/react-query';

import type { Filters } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { stockKeys } from './stock.keys';

/** `GET /api/v1/kpis/bin-utilization`. It is about now, whatever range the user has chosen. */
export function useBinUtilization({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: stockKeys.binUtilization({ warehouseCode }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/bin-utilization', { query: { warehouseCode }, signal }),
  });
}
