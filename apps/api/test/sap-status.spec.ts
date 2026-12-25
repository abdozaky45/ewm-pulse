import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { AppModule } from '../src/app.module';
import { startSapMock } from './support/sap-mock';
import { startTestApp, testConfig } from './support/test-app';

let app: NestFastifyApplication;

afterEach(() => app.close());

async function getStatus(sapBaseUrl: string) {
  app = await startTestApp(AppModule.register(testConfig({ SAP_BASE_URL: sapBaseUrl })));
  return app.inject({ method: 'GET', url: '/api/v1/sap/status' });
}

it('GET /api/v1/sap/status reports a system that answers', async () => {
  const sap = await startSapMock(new Date('2026-03-18T12:00:00Z'));

  const response = await getStatus(sap.baseUrl);
  await sap.close();

  expect(response.statusCode).toBe(200);
  expect(response.json()).toMatchObject({
    data: {
      adapter: 'mock',
      host: new URL(sap.baseUrl).host,
      reachable: true,
      latencyMs: expect.any(Number) as number,
      problem: null,
      problemCode: null,
    },
  });
});

it('GET /api/v1/sap/status answers 200 when SAP is down', async () => {
  const response = await getStatus('http://127.0.0.1:1/some/path');

  expect(response.statusCode).toBe(200);
  expect(response.json()).toMatchObject({
    data: {
      host: '127.0.0.1:1',
      reachable: false,
      latencyMs: null,
      problem: 'SAP cannot be reached.',
      problemCode: 'SAP_UNREACHABLE',
    },
  });
});
