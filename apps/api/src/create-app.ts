import type { DynamicModule } from '@nestjs/common';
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
  sendRequestIdHeader(app.getHttpAdapter().getInstance());

  return app;
}
