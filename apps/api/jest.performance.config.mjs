import base from './jest.integration.config.mjs';

/**
 * Measures how fast the KPIs are. Not part of CI, because the speed of a shared machine says nothing.
 *
 * @type {import('jest').Config}
 */
export default {
  ...base,
  testMatch: ['**/*.performance.ts'],
  testTimeout: 120_000,
};
