import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { AppModule } from '../src/app.module';
import { startTestApp, testConfig } from './support/test-app';

const KPIS = [
  'overview',
  'throughput',
  'task-aging',
  'cycle-time',
  'bin-utilization',
  'stock',
  'deliveries',
];

/** PostgreSQL and Redis are both down, so what is rejected here never asks them. */
let app: NestFastifyApplication;

beforeAll(async () => {
  app = await startTestApp(AppModule.register(testConfig()));
});

afterAll(() => app.close());

async function get(path: string) {
  const response = await app.inject({ method: 'GET', url: `/api/v1/kpis/${path}` });
  const { error } = response.json<{
    error: { code: string; details?: { path: string; code: string; message: string }[] };
  }>();
  return { status: response.statusCode, ...error };
}

describe.each(KPIS)('GET /api/v1/kpis/%s answers 400 to', (kpi) => {
  it.each([
    ['a range that ends before it begins', 'from=2026-03-02T00:00:00Z&to=2026-03-01T00:00:00Z'],
    ['more than a year', 'from=2020-01-01T00:00:00Z&to=2022-01-01T00:00:00Z'],
    ['an end without a beginning', 'to=2026-03-01T00:00:00Z'],
    ['a time without an offset', 'from=2026-03-01T00:00:00'],
    ['a day that does not exist', 'from=2026-02-30'],
    ['a time on a day that does not exist', 'from=2026-02-30T00:00:00Z'],
    ['a day in another format', 'from=01.03.2026'],
    ['an hour that does not exist', 'from=2026-02-20T25:00:00Z'],
  ])('%s', async (_, query) => {
    expect(await get(`${kpi}?${query}`)).toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
      details: [{ path: 'from' }],
    });
  });

  it.each([
    ['an unknown time zone', 'timeZone=Mars/Olympus', 'timeZone'],
    ['a fixed offset as time zone', 'timeZone=%2B02:00', 'timeZone'],
    ['an unknown preset', 'preset=lastCentury', 'preset'],
    ['a preset with a beginning', 'preset=today&from=2026-03-01T00:00:00Z', 'preset'],
    ['no warehouse', 'warehouseCode=', 'warehouseCode'],
    ['a warehouse code that is too long', 'warehouseCode=WH001', 'warehouseCode'],
    ['what it does not know', 'color=blue', 'color'],
  ])('%s', async (_, query, path) => {
    expect(await get(`${kpi}?${query}`)).toMatchObject({ status: 400, details: [{ path }] });
  });
});

it.each([
  ['throughput?bucket=week', 'bucket'],
  ['throughput?bucket=hour&preset=last30Days', 'bucket'],
  ['stock?top=0', 'top'],
  ['stock?top=51', 'top'],
  ['stock?top=1.5', 'top'],
])('GET /api/v1/kpis/%s answers 400', async (url, path) => {
  expect(await get(url)).toMatchObject({ status: 400, details: [{ path }] });
});

it('says in words what is wrong', async () => {
  const { details } = await get('overview?from=yesterday&timeZone=Berlin');

  expect(details).toEqual([
    {
      path: 'from',
      code: 'isMoment',
      message:
        'from must be a day, such as 2026-03-01, or a time with an offset, such as 2026-03-01T00:00:00+01:00',
    },
    {
      path: 'timeZone',
      code: 'isTimeZone',
      message: 'timeZone must be a time zone, such as Europe/Berlin',
    },
  ]);
});
