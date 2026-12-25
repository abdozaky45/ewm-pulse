import { useQuery } from '@tanstack/react-query';

import type { Filters } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { deliveriesKeys } from './deliveries.keys';

/** `GET /api/v1/kpis/deliveries`. It is about now, whatever range the user has chosen. */
export function useDeliveries({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: deliveriesKeys.open({ warehouseCode }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/deliveries', { query: { warehouseCode }, signal }),
  });
}
