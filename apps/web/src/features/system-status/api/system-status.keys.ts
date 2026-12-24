/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const systemStatusKeys = {
  all: ['system-status'] as const,
  readiness: () => [...systemStatusKeys.all, 'readiness'] as const,
};
