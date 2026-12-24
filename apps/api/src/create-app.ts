import { type DynamicModule, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Logger } from 'nestjs-pino';

import { answerRouterError } from './shared/http/router-error';
import { resolveRequestId, sendRequestIdHeader } from './shared/http/request-id';

/** Builds the application without starting it. The server, scripts and tests all use this. */
export async function createApp(rootModule: DynamicModule): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    rootModule,
    new FastifyAdapter({ genReqId: resolveRequestId, frameworkErrors: answerRouterError }),
    { bufferLogs: true, abortOnError: false },
  );

  app.useLogger(app.get(Logger));
  // Every route is served under /api/v1, unless its controller is VERSION_NEUTRAL. This is not a
  // global prefix because Nest then skips middleware, and so request logs, for any other path.
  app.enableVersioning({ type: VersioningType.URI, prefix: 'api/v', defaultVersion: '1' });
  sendRequestIdHeader(app.getHttpAdapter().getInstance());

  return app;
}
