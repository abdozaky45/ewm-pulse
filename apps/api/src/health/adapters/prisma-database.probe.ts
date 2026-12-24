import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import { Prisma } from '../../shared/database/generated/client';
import { DatabaseProbe } from '../ports/database-probe.port';

@Injectable()
export class PrismaDatabaseProbe extends DatabaseProbe {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  async check(): Promise<void> {
    try {
      await this.database.client.$queryRaw`SELECT 1`;
    } catch (error) {
      throw new Error(`The test query failed: ${reasonFor(error)}`, { cause: error });
    }
  }
}

/** When Prisma cannot connect, its message has no reason in it. Only the code says why. */
function reasonFor(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code : error.name;
  return [code, error.message.trim().split('\n').at(-1)].join(' ');
}
