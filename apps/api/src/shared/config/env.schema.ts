import { z } from 'zod';

import { findTimeZone } from '../time/local-time';
import { checkSapEnv, sapEnv } from './sap-env';
import { syncEnv } from './sync-env';

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const timeZone = z.string().transform((name, context) => {
  const found = findTimeZone(name);
  if (found === undefined) {
    context.addIssue('must be a time zone such as Europe/Berlin');
    return z.NEVER;
  }
  return found;
});

/**
 * Every environment variable the API reads. Add new ones here and to the root `.env.example`;
 * nothing else in the code may read `process.env`.
 */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_HOST: z.string().default('localhost'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(3100),
    LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
    TIME_ZONE: timeZone.default('UTC'),
    DATABASE_URL: z.url({
      protocol: /^postgres(ql)?$/,
      error: 'must be set to a postgresql:// URL',
    }),
    REDIS_URL: z.url({ protocol: /^rediss?$/, error: 'must be set to a redis:// URL' }),
    KPI_CACHE_SECONDS: z.coerce.number().int().min(0).max(3600).default(60),
    ...sapEnv,
    ...syncEnv,
  })
  .superRefine(checkSapEnv);

export type Env = z.infer<typeof envSchema>;
