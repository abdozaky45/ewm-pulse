import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { SYNC_ENTITIES, SyncEntityUseCase } from '../../src/sync';
import { startIntegrationApp } from '../integration/support/integration-app';
import { startSapMock, type TestSapMock } from '../support/sap-mock';

/** Of the median. The dashboard asks for all of them at once. */
const LIMIT_MS = 200;
const REQUESTS = 15;

/** Every KPI, and those that read a lot also with more to read. */
const PATHS = [
  'overview',
  'overview?preset=last30Days',
  'throughput',
  'throughput?preset=last30Days',
  'throughput?preset=last7Days&bucket=hour',
  'task-aging',
  'cycle-time',
  'cycle-time?preset=last30Days',
  'bin-utilization',
  'stock',
  'stock?top=50',
  'deliveries',
];

let sap: TestSapMock;
let app: NestFastifyApplication;
const report: string[] = [];

/**
 * With everything that the mock has by default: three warehouses, and 30 days of work. Without `ANALYZE`, because
 * PostgreSQL has no statistics after a first sync either, for up to a minute. That is when bad plans show.
 */
beforeAll(async () => {
  sap = await startSapMock(new Date(), { size: 'medium', maxPageSize: 500 });
  app = await startIntegrationApp({ SAP_BASE_URL: sap.baseUrl, KPI_CACHE_SECONDS: '0' });
  for (const entity of SYNC_ENTITIES) {
    await app.get(SyncEntityUseCase).execute({ entity, mode: 'full' });
  }
  const { client } = app.get(DatabaseContext);
  const counts = await Promise.all([
    client.warehouseTask.count(),
    client.storageBin.count(),
    client.physicalStock.count(),
    client.deliveryOrder.count(),
  ]);
  report.push(`tasks, bins, stock, deliveries: ${counts.join(', ')}`);
});

afterAll(async () => {
  process.stdout.write(`\nWithout the cache, in milliseconds:\n${report.join('\n')}\n`);
  await app.close();
  await sap.close();
});

it.each(PATHS)('GET /api/v1/kpis/%s is fast enough', async (path) => {
  // The first request also loads code and opens connections.
  await measure(path);
  const times: number[] = [];
  for (let request = 0; request < REQUESTS; request += 1) {
    times.push(await measure(path));
  }

  const sorted = times.toSorted((a, b) => a - b);
  const median = sorted[Math.floor(REQUESTS / 2)] ?? Infinity;
  const slowest = sorted.at(-1) ?? Infinity;
  report.push(
    `${path.padEnd(42)} median ${median.toFixed(1).padStart(6)}   slowest ${slowest.toFixed(1).padStart(6)}`,
  );
  expect(median).toBeLessThan(LIMIT_MS);
});

async function measure(path: string): Promise<number> {
  const startedAt = performance.now();
  const response = await app.inject({ method: 'GET', url: `/api/v1/kpis/${path}` });
  const duration = performance.now() - startedAt;
  expect(response.statusCode).toBe(200);
  return duration;
}
