import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { AppModule } from '../../../src/app.module';
import { AppConfig } from '../../../src/shared/config/app-config';
import { DatabaseContext } from '../../../src/shared/database/database-context';
import { startTestApp } from '../../support/test-app';

/**
 * Starts the whole app, connected to the containers. Pass `env` to change a setting. The background sync is
 * off, so that nothing happens behind the back of a test.
 */
export function startIntegrationApp(
  env: Readonly<Record<string, string>> = {},
): Promise<NestFastifyApplication> {
  const { DATABASE_URL, REDIS_URL } = process.env;
  const config = AppConfig.fromEnv({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL,
    REDIS_URL,
    SYNC_ENABLED: 'false',
    ...env,
  });
  return startTestApp(AppModule.register(config));
}

/** Empties every table, so that a test doesn't depend on what ran before it. */
export async function emptyDatabase(app: NestFastifyApplication): Promise<void> {
  const { client } = app.get(DatabaseContext);
  const tables = await client.$queryRaw<{ name: string }[]>`
    SELECT quote_ident(tablename) AS name FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;

  await client.$executeRawUnsafe(`TRUNCATE ${tables.map(({ name }) => name).join(', ')} CASCADE`);
}
