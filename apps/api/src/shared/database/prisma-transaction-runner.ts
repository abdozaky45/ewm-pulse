import { Injectable } from '@nestjs/common';

import { DatabaseContext } from './database-context';
import { TransactionRunner } from './transaction-runner.port';

@Injectable()
export class PrismaTransactionRunner extends TransactionRunner {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.database.runInTransaction(work);
  }
}
