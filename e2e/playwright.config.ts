import { defineConfig, devices } from '@playwright/test';

// Not the ports of `pnpm dev`, so that both can run at the same time.
const API_PORT = 3190;
const SAP_MOCK_PORT = 3191;
const WEB_PORT = 4190;

const isCi = Boolean(process.env.CI);

/** Tests the built apps. PostgreSQL and Redis must be running, and are found through `.env`. */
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
      env: { SAP_MOCK_PORT: String(SAP_MOCK_PORT), SAP_MOCK_SIZE: 'small' },
      port: SAP_MOCK_PORT,
      reuseExistingServer: false,
    },
    {
      name: 'api',
      command: 'pnpm start',
      cwd: '../apps/api',
      env: {
        API_PORT: String(API_PORT),
        LOG_LEVEL: 'warn',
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
