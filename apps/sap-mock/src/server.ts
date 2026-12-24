import Fastify, { type FastifyInstance } from 'fastify';

import { answerCollection } from './odata/answer.ts';
import { ODataError } from './odata/odata-error.ts';
import { createServices } from './services/index.ts';
import type { Size } from './simulation/catalog.ts';
import { Simulation } from './simulation/simulation.ts';

export interface SapMockOptions {
  /** The same seed gives the same data. */
  readonly seed?: number;
  readonly size?: Size;
  /** The clock. Tasks progress as it moves. */
  readonly now?: () => Date;
  /** The most records in one answer. A longer one has a link to the rest. */
  readonly maxPageSize?: number;
}

const SERVICE_ROOT = '/sap/opu/odata4/sap';
const NOT_FOUND = new ODataError(404, 'MOCK/NOT_FOUND', 'The mock has no such resource');

/** Creates the server without starting it. Every request is allowed; there is nothing to protect. */
export function createSapMock({
  seed = 1,
  size = 'medium',
  now = () => new Date(),
  maxPageSize = 500,
}: SapMockOptions = {}): FastifyInstance {
  const app = Fastify();
  const services = createServices(new Simulation(seed, size));

  for (const { path, entitySets } of services) {
    for (const entitySet of entitySets) {
      app.get(`${SERVICE_ROOT}/${path}/${entitySet.name}`, (request) => {
        // Not the parsed query, because Fastify reads it like a form.
        const [, search = ''] = request.url.split('?', 2);
        return answerCollection(entitySet, search, { now: now(), maxPageSize });
      });
    }
  }

  app.setNotFoundHandler((_request, reply) => reply.status(404).send(NOT_FOUND.body));
  app.setErrorHandler((error, _request, reply) => {
    const failure =
      error instanceof ODataError
        ? error
        : new ODataError(500, 'MOCK/INTERNAL', error instanceof Error ? error.message : 'Unknown');
    return reply.status(failure.status).send(failure.body);
  });
  return app;
}
