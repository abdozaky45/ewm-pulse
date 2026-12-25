import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

let app: NestFastifyApplication;

beforeAll(async () => {
  app = await startIntegrationApp();
  await emptyDatabase(app);
});

afterAll(() => app.close());

async function list(): Promise<unknown> {
  const response = await app.inject({ method: 'GET', url: '/api/v1/warehouses' });
  expect(response.statusCode).toBe(200);
  return response.json<{ data: unknown }>().data;
}

it('GET /warehouses lists what SAP still has, in alphabetical order', async () => {
  expect(await list()).toEqual([]);

  const now = new Date();
  const row = { contentHash: '', firstSeenAt: now, lastSeenAt: now };
  await app.get(DatabaseContext).client.warehouse.createMany({
    data: [
      { ...row, warehouseCode: 'WH02' },
      { ...row, warehouseCode: 'GONE', deletedAt: now },
      { ...row, warehouseCode: 'WH01' },
    ],
  });

  expect(await list()).toEqual([{ warehouseCode: 'WH01' }, { warehouseCode: 'WH02' }]);
});
