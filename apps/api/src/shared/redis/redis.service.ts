import { Injectable, Logger, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

import { AppConfig } from '../config/app-config';

const CONNECT_TIMEOUT_MS = 5_000;
const COMMAND_TIMEOUT_MS = 5_000;

const logger = new Logger('Redis');

/**
 * The shared Redis client, with the full typed command API of ioredis. It reconnects by itself,
 * so the API can start, and report that it is not ready, while Redis is down.
 */
@Injectable()
export class RedisService extends Redis implements OnModuleInit, OnApplicationShutdown {
  constructor(config: AppConfig) {
    super(config.redisUrl, {
      lazyConnect: true,
      connectTimeout: CONNECT_TIMEOUT_MS,
      commandTimeout: COMMAND_TIMEOUT_MS,
    });

    // Every reconnect attempt emits an error, so report only the first one of an outage.
    let outageReported = false;
    this.on('error', (error: NodeJS.ErrnoException) => {
      if (!outageReported) {
        logger.warn(`Not reachable, retrying: ${error.message || (error.code ?? 'unknown error')}`);
        outageReported = true;
      }
    });
    this.on('ready', () => {
      logger.log('Connected');
      outageReported = false;
    });
  }

  /** Starts connecting without waiting, so an outage does not stop the API from starting. */
  onModuleInit(): void {
    this.connect().catch(() => {
      // Already reported by the error event above.
    });
  }

  /** Runs after the HTTP server has closed, so requests in progress can finish their commands. */
  async onApplicationShutdown(): Promise<void> {
    try {
      if (this.status === 'ready') {
        await this.quit();
      }
    } catch (error) {
      logger.warn(
        `Did not close cleanly: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.disconnect();
    }
  }
}
