import 'reflect-metadata';

import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { AppModule } from './app.module';
import { createApp } from './create-app';
import { AppConfig } from './shared/config/app-config';
import { createOpenApiDocument } from './shared/openapi/document';

/**
 * Run through `pnpm --filter api openapi`, which compiles to a folder of its own. Using `dist` would
 * break an API that is running from there with `pnpm dev`.
 *
 * The document depends only on the code. The app never starts, so nothing connects to these.
 */
const config = AppConfig.fromEnv({
  LOG_LEVEL: 'error',
  DATABASE_URL: 'postgresql://unused',
  REDIS_URL: 'redis://unused',
});

async function main(): Promise<void> {
  const app = await createApp(AppModule.register(config));
  const document = createOpenApiDocument(app);
  await app.close();

  const path = resolve('openapi.json');
  await writeFile(path, `${JSON.stringify(document, null, 2)}\n`);
  process.stdout.write(`Wrote ${path}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? (error.stack ?? '') : String(error)}\n`);
  process.exit(1);
});
