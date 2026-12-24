import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

import { z } from 'zod';

const ENV_FILE = resolve(import.meta.dirname, '../../.env');

/** `/` means the same origin as the page: the dev proxy, or a reverse proxy in production. */
const envSchema = z.object({
  VITE_API_URL: z
    .literal('/')
    .or(z.url({ protocol: /^https?$/, error: 'must be "/" or an http(s):// URL' }))
    .default('/'),
  API_HOST: z.string().default('localhost'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3100),
});

/**
 * Reads and checks the environment when Vite starts, which is the only time it can be wrong: Vite
 * writes the values into the bundle.
 *
 * Vite's own `.env` support is off, because it would also apply `NODE_ENV=development` from the
 * shared file and turn a production build into a development one.
 */
export function readEnv(): z.infer<typeof envSchema> {
  const file = existsSync(ENV_FILE) ? parseEnv(readFileSync(ENV_FILE, 'utf8')) : {};
  const variables = Object.entries({ ...file, ...process.env });
  // An empty value means "not set", as in the API.
  const result = envSchema.safeParse(
    Object.fromEntries(variables.filter(([, value]) => value !== '')),
  );

  if (!result.success) {
    const problems = result.error.issues.map(
      ({ path, message }) => `  - ${path.join('.')}: ${message}`,
    );
    throw new Error(['Invalid environment variables:', ...problems].join('\n'));
  }
  return result.data;
}
