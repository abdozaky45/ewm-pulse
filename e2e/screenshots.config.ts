import { defineConfig, devices } from '@playwright/test';

/** Takes the pictures for the README. Not a test, so neither `pnpm test:e2e` nor CI runs it. See README.md. */
export default defineConfig({
  testDir: 'screenshots',
  outputDir: 'test-results/screenshots',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    // The address of `pnpm demo`, which must be running.
    baseURL: 'http://localhost:4180',
  },
  projects: [
    { name: 'light', use: { colorScheme: 'light' } },
    { name: 'dark', use: { colorScheme: 'dark' } },
  ],
});
