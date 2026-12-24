import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { eventually } from '../support/eventually';
import { startIntegrationApp } from './support/integration-app';

describe('GET /health/ready', () => {
  let app: NestFastifyApplication;

  afterEach(() => app.close());

  /**
   * Asks until the answer has the expected status and names, as an orchestrator would. The app starts
   * without waiting for Redis, so the first answers may still say that it is down.
   */
  async function expectReadiness(status: number, down: string[]): Promise<void> {
    await eventually(async () => {
      const response = await app.inject({ method: 'GET', url: '/health/ready' });
      const body = response.json<{ error?: { details: { path: string }[] } }>();
      const answer = { status: response.statusCode, down: body.error?.details.map((d) => d.path) };
      expect(answer).toEqual({ status, down: down.length > 0 ? down : undefined });
    });
  }

  it('answers 200 once PostgreSQL and Redis respond', async () => {
    app = await startIntegrationApp();

    await expectReadiness(200, []);
  });

  // Port 1 stands for a service that is down. The other one is real.
  it.each([
    ['database', { DATABASE_URL: 'postgresql://nobody@127.0.0.1:1/none' }],
    ['redis', { REDIS_URL: 'redis://127.0.0.1:1' }],
  ])('answers 503 and names only the %s when that is down', async (name, env) => {
    app = await startIntegrationApp(env);

    await expectReadiness(503, [name]);
  });
});
