import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { AppModule } from '../src/app.module';
import { startTestApp, testConfig } from './support/test-app';

let app: NestFastifyApplication;

afterEach(() => app.close());

/** PostgreSQL and Redis are both down. */
async function trigger(payload: object, env: Record<string, string> = {}) {
  app = await startTestApp(AppModule.register(testConfig(env)));
  const response = await app.inject({ method: 'POST', url: '/api/v1/sync/trigger', payload });
  const { error } = response.json<{
    error?: { code: string; details?: { path: string }[] };
  }>();
  return { status: response.statusCode, code: error?.code, details: error?.details };
}

it('POST /api/v1/sync/trigger answers 403 where it is switched off', async () => {
  expect(await trigger({})).toMatchObject({ status: 403, code: 'SYNC_TRIGGER_DISABLED' });
});

it('POST /api/v1/sync/trigger answers 503 at once when Redis is down', async () => {
  expect(await trigger({}, { SYNC_ENABLED: 'true' })).toMatchObject({
    status: 503,
    code: 'QUEUE_UNAVAILABLE',
  });
});

it('POST /api/v1/sync/trigger answers 400 to what it does not know', async () => {
  const answer = await trigger({ entity: 'pallets', mode: 'half' });

  expect(answer.status).toBe(400);
  expect(answer.details?.map(({ path }) => path)).toEqual(['entity', 'mode']);
});

it.each([
  ['a page before the first', 'page=0', 'page'],
  ['a page that is too long', 'pageSize=101', 'pageSize'],
  ['an unknown entity', 'entity=pallets', 'entity'],
  ['an unknown status', 'status=paused', 'status'],
])('GET /api/v1/sync/runs answers 400 to %s', async (_, query, path) => {
  app = await startTestApp(AppModule.register(testConfig()));

  const response = await app.inject({ method: 'GET', url: `/api/v1/sync/runs?${query}` });

  expect(response.statusCode).toBe(400);
  expect(response.json()).toMatchObject({ error: { details: [{ path }] } });
});
