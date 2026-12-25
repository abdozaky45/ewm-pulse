/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const filtersKeys = {
  all: ['filters'] as const,
  warehouses: () => [...filtersKeys.all, 'warehouses'] as const,
};
