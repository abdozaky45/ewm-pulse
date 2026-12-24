import { Global, Module } from '@nestjs/common';

import { DatabaseContext } from './database-context';
import { PrismaTransactionRunner } from './prisma-transaction-runner';
import { PrismaService } from './prisma.service';
import { TransactionRunner } from './transaction-runner.port';

/** `PrismaService` is not exported, because using it directly would bypass a running transaction. */
@Global()
@Module({
  providers: [
    PrismaService,
    DatabaseContext,
    { provide: TransactionRunner, useClass: PrismaTransactionRunner },
  ],
  exports: [DatabaseContext, TransactionRunner],
})
export class DatabaseModule {}
