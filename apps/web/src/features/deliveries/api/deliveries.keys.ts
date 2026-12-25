import type { Filters } from '@/features/filters';

/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const deliveriesKeys = {
  all: ['deliveries'] as const,
  open: (query: Pick<Filters, 'warehouseCode'>) => [...deliveriesKeys.all, 'open', query] as const,
};
