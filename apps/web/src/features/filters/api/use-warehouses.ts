import { useQuery } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { filtersKeys } from './filters.keys';

/** SAP hardly ever gets a new warehouse. */
const REFRESH_EVERY_MS = 5 * 60_000;
/** Before the first sync there are none, and they come soon. */
const REFRESH_EMPTY_EVERY_MS = 5_000;

/** `GET /api/v1/warehouses` */
export function useWarehouses() {
  return useQuery({
    queryKey: filtersKeys.warehouses(),
    queryFn: ({ signal }) => api.get('/api/v1/warehouses', { signal }),
    staleTime: REFRESH_EVERY_MS,
    refetchInterval: ({ state }) =>
      state.data?.length === 0 ? REFRESH_EMPTY_EVERY_MS : REFRESH_EVERY_MS,
  });
}
