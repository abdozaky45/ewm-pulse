import base from './jest.config.mjs';

/**
 * Tests against a real PostgreSQL and Redis, which `globalSetup` starts in containers.
 *
 * @type {import('jest').Config}
 */
export default {
  ...base,
  roots: ['<rootDir>/test/integration'],
  testPathIgnorePatterns: ['/node_modules/'],
  globalSetup: '<rootDir>/test/integration/support/global-setup.ts',
  globalTeardown: '<rootDir>/test/integration/support/global-teardown.ts',
  // The files share one database, and each test starts by emptying it.
  maxWorkers: 1,
  testTimeout: 30_000,
};
