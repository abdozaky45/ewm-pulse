import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

// Not the ports of `pnpm dev`, so that both can run at the same time.
const API_PORT = 3190;
const SAP_MOCK_PORT = 3191;
const WEB_PORT = 4190;

const isCi = Boolean(process.env.CI);

const envFile = resolve(import.meta.dirname, '../.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

/** The same server as in `.env`, but another database on it. */
function besides(variable: 'DATABASE_URL' | 'REDIS_URL', database: string): string {
  const url = new URL(process.env[variable] ?? '');
  url.pathname = database;
  return url.href;
}

/**
 * Tests the built apps. PostgreSQL and Redis must be running, and are found through `.env`. The tests have
 * databases of their own there: this mock is smaller than the one of `pnpm dev`, so a sync would mark most of
 * the data of `pnpm dev` as deleted.
 */
export default defineConfig({
  testDir: 'tests',
  forbidOnly: isCi,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${String(WEB_PORT)}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: [
    {
      name: 'sap-mock',
      command: 'pnpm start',
      cwd: '../apps/sap-mock',
      env: {
        SAP_MOCK_PORT: String(SAP_MOCK_PORT),
        SAP_MOCK_SIZE: 'small',
        SAP_MOCK_TIME_SCALE: '1',
      },
      port: SAP_MOCK_PORT,
      reuseExistingServer: false,
    },
    {
      name: 'api',
      // The first command creates the database, if it isn't there yet.
      command: 'pnpm db:deploy && pnpm start',
      cwd: '../apps/api',
      env: {
        API_PORT: String(API_PORT),
        LOG_LEVEL: 'warn',
        DATABASE_URL: besides('DATABASE_URL', 'ewm_pulse_e2e'),
        REDIS_URL: besides('REDIS_URL', '1'),
        SYNC_ENABLED: 'true',
        SYNC_MANUAL_TRIGGER_ENABLED: 'true',
        // Whatever .env says, these tests never call SAP.
        SAP_ADAPTER: 'mock',
        SAP_BASE_URL: `http://localhost:${String(SAP_MOCK_PORT)}`,
      },
      // Not /health/ready: when a service is down, a failed test says so better than a timeout.
      url: `http://localhost:${String(API_PORT)}/health/live`,
      stdout: 'pipe',
      reuseExistingServer: false,
    },
    {
      name: 'web',
      command: `pnpm preview --port ${String(WEB_PORT)} --strictPort`,
      cwd: '../apps/web',
      // Where the preview server forwards API requests to.
      env: { API_PORT: String(API_PORT) },
      url: `http://localhost:${String(WEB_PORT)}`,
      reuseExistingServer: false,
    },
  ],
});
