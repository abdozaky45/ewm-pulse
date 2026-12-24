/** Every query key of this feature. Keys start with the feature, so they cannot clash. */
export const syncKeys = {
  all: ['sync'] as const,
  sapStatus: () => [...syncKeys.all, 'sap-status'] as const,
};
