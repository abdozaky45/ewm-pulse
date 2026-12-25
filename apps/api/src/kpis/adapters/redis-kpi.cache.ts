import { createHash } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { AppConfig } from '../../shared/config/app-config';
import { RedisService } from '../../shared/redis/redis.service';
import { KpiCache } from '../ports/kpi-cache.port';

const ISO_TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;

@Injectable()
export class RedisKpiCache extends KpiCache {
  private readonly logger = new Logger(RedisKpiCache.name);

  constructor(
    private readonly redis: RedisService,
    private readonly config: AppConfig,
  ) {
    super();
  }

  async find<T extends object>(key: string): Promise<T | undefined> {
    return this.quietly(async () => {
      const kept = await this.redis.get(nameOf(key));
      return kept === null ? undefined : (JSON.parse(kept, reviveDate) as T);
    });
  }

  async keep(key: string, answer: object): Promise<void> {
    await this.quietly(() =>
      this.redis.set(nameOf(key), JSON.stringify(answer), 'EX', this.config.kpiCacheSeconds),
    );
  }

  /** A KPI can always be calculated again, so nobody has to know when this doesn't work. */
  private async quietly<T>(command: () => Promise<T>): Promise<T | undefined> {
    // While disconnected, the client would queue the command until Redis comes back.
    if (this.config.kpiCacheSeconds === 0 || this.redis.status !== 'ready') {
      return undefined;
    }
    try {
      return await command();
    } catch (error) {
      this.logger.warn({ msg: 'The cache for KPIs does not work', err: error });
      return undefined;
    }
  }
}

/** The key has everything that was asked for, so it can be long. */
function nameOf(key: string): string {
  return `kpi:${createHash('sha256').update(key).digest('hex')}`;
}

function reviveDate(_: string, value: unknown): unknown {
  return typeof value === 'string' && ISO_TIME.test(value) ? new Date(value) : value;
}
