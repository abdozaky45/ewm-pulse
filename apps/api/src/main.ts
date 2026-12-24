import 'reflect-metadata';

import { resolve } from 'node:path';

import { Logger } from '@nestjs/common';

import { AppModule } from './app.module';
import { createApp } from './create-app';
import { AppConfig } from './shared/config/app-config';
import { InvalidEnvironmentError } from './shared/config/invalid-environment.error';
import { loadEnvFile } from './shared/config/load-env-file';
import { serveApiDocs } from './shared/openapi/document';

async function main(): Promise<void> {
  loadEnvFile(resolve(__dirname, '..'));
  const config = AppConfig.fromEnv(process.env);

  const app = await createApp(AppModule.register(config));
  app.enableShutdownHooks();
  if (!config.isProduction) {
    serveApiDocs(app);
  }
  await app.listen(config.http);

  new Logger('Api').log(`Listening on ${await app.getUrl()}`);
}

main().catch((error: unknown) => {
  // The logger may not exist yet, so startup failures go straight to stderr.
  const reason =
    error instanceof InvalidEnvironmentError
      ? error.message
      : error instanceof Error
        ? (error.stack ?? error.message)
        : String(error);
  process.stderr.write(`${reason}\n`);
  process.exit(1);
});
