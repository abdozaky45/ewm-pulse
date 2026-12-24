import { HttpException } from '@nestjs/common';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

import { type ErrorBody, toClientError } from './client-error';
import { createMeta } from './envelope';
import { REQUEST_ID_HEADER } from './request-id';

/**
 * Answers the few requests Fastify rejects before hooks and Nest run, such as `/things/%zz`, so
 * that they get the same body as every other error. Fastify's own message would repeat the URL.
 */
export function answerRouterError(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  const rejected = new HttpException('The URL is not valid.', error.statusCode ?? 400);
  const { status, ...clientError } = toClientError(rejected);
  const body: ErrorBody = { error: clientError, meta: createMeta(request.id) };

  void reply.status(status).header(REQUEST_ID_HEADER, request.id).send(body);
}
