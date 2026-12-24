import { defineConfig } from 'prisma/config';

import { loadEnvFile } from './src/shared/config/load-env-file';

loadEnvFile(__dirname);

const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema',
  migrations: { path: 'prisma/migrations' },
  // Left out when unset, so that `prisma generate` works before a .env exists.
  ...(url ? { datasource: { url } } : {}),
});
