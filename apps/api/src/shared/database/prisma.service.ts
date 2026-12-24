import { AsyncResource } from 'node:async_hooks';

import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { AppConfig } from '../config/app-config';
import { PrismaClient } from './generated/client';

const CONNECTION_TIMEOUT_MS = 5_000;
/** Prisma's default of 5 seconds is short for a statement that touches a whole table of a large warehouse. */
const TRANSACTION_TIMEOUT_MS = 30_000;

const logger = new Logger('Database');

/**
 * Owns the connection pool. It connects on first use, so the API can start, and report that it is
 * not ready, while PostgreSQL is down.
 *
 * Private to this module: everything else goes through `DatabaseContext`.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnApplicationShutdown {
  constructor(config: AppConfig) {
    super({
      adapter: new PrismaPg(
        {
          connectionString: config.databaseUrl,
          connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
        },
        {
          // Bound here, or the log line would carry the ID of whichever request opened the connection.
          onPoolError: AsyncResource.bind((error: Error) => {
            logger.warn(`Lost an idle connection: ${error.message}`);
          }),
        },
      ),
      transactionOptions: { timeout: TRANSACTION_TIMEOUT_MS },
      // The other formats quote the query's arguments in error messages, and so in the logs.
      errorFormat: 'minimal',
    });
  }

  /** Runs after the HTTP server has closed, so requests in progress can finish their queries. */
  async onApplicationShutdown(): Promise<void> {
    await this.$disconnect();
  }
}
