import type { DynamicModule } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { createApp } from '../../src/create-app';
import { AppConfig } from '../../src/shared/config/app-config';

/** Nothing listens on these ports, so a test that needs PostgreSQL or Redis fails visibly. */
export const TEST_CONFIG = AppConfig.fromEnv({
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: 'postgresql://nobody@127.0.0.1:1/none',
  REDIS_URL: 'redis://127.0.0.1:1',
});

/** Starts the app as `main.ts` does, but without opening a port. Send requests with `inject`. */
export async function startTestApp(rootModule: DynamicModule): Promise<NestFastifyApplication> {
  const app = await createApp(rootModule);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  return app;
}
