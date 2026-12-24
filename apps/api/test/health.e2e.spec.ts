import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { AppModule } from '../src/app.module';
import { startTestApp, TEST_CONFIG } from './support/test-app';

/** PostgreSQL and Redis are both unreachable here, which is the case these routes exist for. */
describe('health', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await startTestApp(AppModule.register(TEST_CONFIG));
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health/live answers 200 while the dependencies are down', async () => {
    const response = await app.inject({ method: 'GET', url: '/health/live' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      data: { status: 'up' },
      meta: {
        requestId: response.headers['x-request-id'],
        timestamp: expect.any(String) as unknown,
      },
    });
  });

  it('GET /health/ready answers 503 and names what is down', async () => {
    const response = await app.inject({ method: 'GET', url: '/health/ready' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      error: { code: 'NOT_READY', details: [{ path: 'database' }, { path: 'redis' }] },
    });
    expect(response.body).not.toContain('127.0.0.1');
  });
});
