import 'reflect-metadata';

import { resolve } from 'node:path';

import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';

import { AppModule } from './app.module';
import { AppConfig } from './shared/config/app-config';
import { InvalidEnvironmentError } from './shared/config/invalid-environment.error';
import { loadEnvFile } from './shared/config/load-env-file';

async function main(): Promise<void> {
  loadEnvFile(resolve(__dirname, '..'));
  const config = AppConfig.fromEnv(process.env);

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.register(config),
    new FastifyAdapter(),
  );
  await app.listen(config.http);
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
