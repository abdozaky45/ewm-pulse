import { z } from 'zod';

import { type Size, SIZES } from './simulation/catalog.ts';

const envSchema = z.object({
  SAP_MOCK_HOST: z.string().default('localhost'),
  SAP_MOCK_PORT: z.coerce.number().int().min(1).max(65535).default(3110),
  SAP_MOCK_SEED: z.coerce.number().int().default(1),
  SAP_MOCK_SIZE: z.enum(Object.keys(SIZES) as Size[]).default('medium'),
  SAP_MOCK_TIME_SCALE: z.coerce.number().min(1).max(1_440).default(1),
});

/** @throws an error that names every variable with a bad value. */
export function readEnv(
  source: Readonly<Record<string, string | undefined>>,
): z.infer<typeof envSchema> {
  // An empty value in `.env` means "not set", so defaults apply to it.
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = envSchema.safeParse(present);

  if (!result.success) {
    const problems = result.error.issues.map(
      ({ path, message }) => `  - ${path.join('.')}: ${message}`,
    );
    throw new Error(['Invalid environment variables:', ...problems].join('\n'));
  }
  return result.data;
}
