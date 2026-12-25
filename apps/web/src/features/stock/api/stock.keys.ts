import type { Filters } from '@/features/filters';

/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const stockKeys = {
  all: ['stock'] as const,
  binUtilization: (query: Pick<Filters, 'warehouseCode'>) =>
    [...stockKeys.all, 'bin-utilization', query] as const,
  stock: (query: Filters) => [...stockKeys.all, 'stock', query] as const,
};
