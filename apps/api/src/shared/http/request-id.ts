import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

import type { FastifyInstance } from 'fastify';

export const REQUEST_ID_HEADER = 'x-request-id';

/** Strict, because the value is copied into logs and into the response. */
const SAFE_REQUEST_ID = /^[\w.-]{1,100}$/;

/** Keeps the caller's request ID when it is safe, so one ID can follow a request across services. */
export function resolveRequestId(request: Pick<IncomingMessage, 'headers'>): string {
  const received = request.headers[REQUEST_ID_HEADER];
  return typeof received === 'string' && SAFE_REQUEST_ID.test(received) ? received : randomUUID();
}

/** A hook, not Nest middleware, so that responses sent before routing carry the header too. */
export function sendRequestIdHeader(server: FastifyInstance): void {
  server.addHook('onRequest', (request, reply, done) => {
    reply.header(REQUEST_ID_HEADER, request.id);
    done();
  });
}
