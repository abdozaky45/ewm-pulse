import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import base from './jest.config.mjs';

// Here and not in the test, because Jest gives tests a copy of the environment.
const envFile = resolve(import.meta.dirname, '../../.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

/**
 * Asks the sandbox of the SAP Business Accelerator Hub. Needs `SAP_SANDBOX_API_KEY` and the internet, so
 * nothing else runs it.
 *
 * @type {import('jest').Config}
 */
export default {
  ...base,
  testMatch: ['**/*.sandbox.ts'],
  testTimeout: 120_000,
};
