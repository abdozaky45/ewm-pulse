import { DatabaseContext } from '../database-context';
import { PrismaTransactionRunner } from '../prisma-transaction-runner';
import type { PrismaService } from '../prisma.service';

/** Stands in for Prisma. Rollback itself is PostgreSQL's job and needs a real database to test. */
function setUp() {
  const transactionClient = { name: 'transaction' };
  const $transaction = jest.fn((work: (client: unknown) => Promise<unknown>) =>
    work(transactionClient),
  );
  const prisma = { $transaction } as unknown as PrismaService;
  const database = new DatabaseContext(prisma);

  return {
    prisma,
    transactionClient,
    $transaction,
    database,
    runner: new PrismaTransactionRunner(database),
  };
}

describe('PrismaTransactionRunner', () => {
  it('gives repositories the transaction client only while the work runs', async () => {
    const { prisma, transactionClient, database, runner } = setUp();

    expect(database.client).toBe(prisma);
    await runner.run(async () => {
      await Promise.resolve();
      expect(database.client).toBe(transactionClient);
    });
    expect(database.client).toBe(prisma);
  });

  it('joins the running transaction instead of opening a second one', async () => {
    const { $transaction, runner } = setUp();

    await expect(runner.run(() => runner.run(() => Promise.resolve('done')))).resolves.toBe('done');
    expect($transaction).toHaveBeenCalledTimes(1);
  });

  it('keeps concurrent work outside the transaction', async () => {
    const { prisma, database, runner } = setUp();
    const seen: unknown[] = [];

    await Promise.all([
      runner.run(() => Promise.resolve()),
      Promise.resolve().then(() => seen.push(database.client)),
    ]);

    expect(seen).toEqual([prisma]);
  });

  it('rethrows the error from the work', async () => {
    const { runner } = setUp();

    await expect(runner.run(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
  });
});
