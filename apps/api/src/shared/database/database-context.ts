import { AsyncLocalStorage } from 'node:async_hooks';

import { Injectable } from '@nestjs/common';

import type { Prisma } from './generated/client';
import { PrismaService } from './prisma.service';

/**
 * How repositories reach the database. `client` is the running transaction when there is one, and
 * the plain client otherwise, so a repository takes part in a transaction without knowing about it.
 */
@Injectable()
export class DatabaseContext {
  private readonly transaction = new AsyncLocalStorage<Prisma.TransactionClient>();

  constructor(private readonly prisma: PrismaService) {}

  get client(): Prisma.TransactionClient {
    return this.transaction.getStore() ?? this.prisma;
  }

  /** Runs `work` in one transaction. Inside another transaction, it joins that one. */
  async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    if (this.transaction.getStore()) {
      return work();
    }
    return this.prisma.$transaction((client) => this.transaction.run(client, work));
  }
}
