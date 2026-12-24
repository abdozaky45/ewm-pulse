import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { RedisService } from '../../src/shared/redis/redis.service';
import { SYNC_ENTITIES } from '../../src/sync';
import { eventually } from '../support/eventually';
import { startSapMock, type TestSapMock } from '../support/sap-mock';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

let sap: TestSapMock;
let app: NestFastifyApplication;

beforeAll(async () => {
  sap = await startSapMock(new Date());
  // So that requests would overlap if nothing prevented it.
  sap.delayMs = 20;

  const quiet = await startIntegrationApp();
  await emptyDatabase(quiet);
  await quiet.get(RedisService).flushdb();
  await quiet.close();
});

afterAll(() => sap.close());

it('fills an empty database by itself, with at most two requests to SAP at a time', async () => {
  app = await startIntegrationApp({ SYNC_ENABLED: 'true', SAP_BASE_URL: sap.baseUrl });
  const { client } = app.get(DatabaseContext);

  await eventually(async () => {
    const runs = await client.syncRun.findMany({ where: { status: 'succeeded' } });
    const synced = runs.map(({ entity, warehouseCode }) => `${entity} ${warehouseCode ?? '-'}`);
    expect(synced.toSorted()).toEqual(
      SYNC_ENTITIES.flatMap((entity) =>
        entity === 'warehouses' ? ['warehouses -'] : [`${entity} WH01`, `${entity} WH02`],
      ).toSorted(),
    );
  }, 25_000);

  expect(await client.syncRun.count()).toBe(13);
  expect(sap.requests.length).toBeGreaterThan(50);
  expect(sap.peak).toBe(2);
  await app.close();
});
