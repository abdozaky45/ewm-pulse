/** @type {import('jest').Config} */
export default {
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testMatch: ['**/*.spec.ts'],
  // These need Docker and run on their own, with jest.integration.config.mjs.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/test/integration/'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  setupFiles: ['reflect-metadata'],
  clearMocks: true,
  collectCoverageFrom: ['src/**/*.ts', '!src/**/__tests__/**', '!src/shared/database/generated/**'],
  coverageReporters: ['text-summary', 'lcov'],
};
