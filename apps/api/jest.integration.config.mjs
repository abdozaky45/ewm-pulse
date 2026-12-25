import base from './jest.config.mjs';

/**
 * Tests against a real PostgreSQL and Redis, which `globalSetup` starts in containers.
 *
 * @type {import('jest').Config}
 */
export default {
  ...base,
  testMatch: ['<rootDir>/test/integration/**/*.spec.ts', '<rootDir>/src/**/*.integration.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  globalSetup: '<rootDir>/test/integration/support/global-setup.ts',
  globalTeardown: '<rootDir>/test/integration/support/global-teardown.ts',
  // The files share one database, and each test starts by emptying it.
  maxWorkers: 1,
  // Some tests wait for a whole sync, twice.
  testTimeout: 90_000,
};
