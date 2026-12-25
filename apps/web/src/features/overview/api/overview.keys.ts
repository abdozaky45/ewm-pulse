import type { Filters } from '@/features/filters';

/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const overviewKeys = {
  all: ['overview'] as const,
  overview: (query: Filters) => [...overviewKeys.all, query] as const,
};
