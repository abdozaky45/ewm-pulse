import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { DatabaseContext } from '../../src/shared/database/database-context';
import { TransactionRunner } from '../../src/shared/database/transaction-runner.port';
import { emptyDatabase, startIntegrationApp } from './support/integration-app';

const ID = '019b0000-0000-7000-8000-000000000001';

describe('TransactionRunner', () => {
  let app: NestFastifyApplication;
  let transactions: TransactionRunner;
  let database: DatabaseContext;

  beforeAll(async () => {
    app = await startIntegrationApp();
    transactions = app.get(TransactionRunner);
    database = app.get(DatabaseContext);
  });

  beforeEach(() => emptyDatabase(app));

  afterAll(() => app.close());

  const startRun = (id?: string) =>
    database.client.syncRun.create({
      data: { adapter: 'mock', entity: 'storageBins', mode: 'full', ...(id && { id }) },
    });
  const countRuns = () => database.client.syncRun.count();

  /** Two writes that belong together. PostgreSQL rejects the second, because the ID is taken. */
  const writeFailingPair = async () => {
    await startRun(ID);
    await startRun(ID);
  };

  it('keeps nothing of a pair of writes when the second one fails', async () => {
    await expect(transactions.run(writeFailingPair)).rejects.toMatchObject({ code: 'P2002' });

    expect(await countRuns()).toBe(0);
  });

  it('is what makes the difference: without it, the first write stays', async () => {
    await expect(writeFailingPair()).rejects.toMatchObject({ code: 'P2002' });

    expect(await countRuns()).toBe(1);
  });

  it('keeps nothing when the failure is in a nested run', async () => {
    const work = transactions.run(async () => {
      await startRun();
      await transactions.run(async () => {
        await startRun();
        throw new Error('boom');
      });
    });

    await expect(work).rejects.toThrow('boom');
    expect(await countRuns()).toBe(0);
  });

  it('keeps every write when the work succeeds, and returns its result', async () => {
    const result = await transactions.run(async () => {
      await startRun();
      await startRun();
      return 'done';
    });

    expect(result).toBe('done');
    expect(await countRuns()).toBe(2);
  });
});
