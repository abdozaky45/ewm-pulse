import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

const UUID_V7 = /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

const RUN = { adapter: 'mock', entity: 'storageBins', mode: 'full' } as const;

/** What the schema and the migrations promise. */
describe('sync_runs', () => {
  let app: NestFastifyApplication;
  let database: DatabaseContext;

  beforeAll(async () => {
    app = await startIntegrationApp();
    database = app.get(DatabaseContext);
  });

  beforeEach(() => emptyDatabase(app));

  afterAll(() => app.close());

  it('starts a run with only what is known at that time', async () => {
    const before = Date.now();

    const { id } = await database.client.syncRun.create({ data: RUN });

    const run = await database.client.syncRun.findUniqueOrThrow({ where: { id } });
    expect(run).toEqual({
      ...RUN,
      id: expect.stringMatching(UUID_V7) as unknown,
      warehouseCode: null,
      status: 'running',
      startedAt: expect.any(Date) as unknown,
      finishedAt: null,
      durationMs: null,
      error: null,
      errorCode: null,
      fetchedCount: 0,
      storedCount: 0,
      skippedCount: 0,
      deletedCount: 0,
    });
    // A wrong time zone would be off by an hour or more. The clocks may differ by a few seconds.
    expect(Math.abs(run.startedAt.getTime() - before)).toBeLessThan(60_000);
  });

  it('stores the outcome of a run as it was given', async () => {
    const outcome = {
      status: 'failed',
      finishedAt: new Date('2026-01-05T06:07:08.123Z'),
      error: 'The adapter did not answer. – ünïcode',
      errorCode: 'SAP_TIMEOUT',
      fetchedCount: 12,
      storedCount: 9,
      skippedCount: 3,
      deletedCount: 1,
      durationMs: 1234,
    } as const;
    const { id } = await database.client.syncRun.create({ data: RUN });

    await database.client.syncRun.update({ where: { id }, data: outcome });

    const run = await database.client.syncRun.findUniqueOrThrow({ where: { id } });
    expect(run).toMatchObject(outcome);
  });

  it('gives later runs higher IDs', async () => {
    const ids: string[] = [];
    for (let run = 0; run < 3; run += 1) {
      ids.push((await database.client.syncRun.create({ data: RUN })).id);
    }

    const stored = await database.client.syncRun.findMany({ orderBy: { id: 'asc' } });

    expect(stored.map(({ id }) => id)).toEqual(ids);
  });

  it('rejects an adapter name that does not fit its column', async () => {
    const create = database.client.syncRun.create({ data: { ...RUN, adapter: 'x'.repeat(51) } });

    await expect(create).rejects.toMatchObject({ code: 'P2000' });
    expect(await database.client.syncRun.count()).toBe(0);
  });
});
