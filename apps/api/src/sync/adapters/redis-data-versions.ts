import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { RedisService } from '../../shared/redis/redis.service';
import type { SyncEntity } from '../domain/sync-run';
import { DataVersions } from '../ports/data-versions.port';

const keyOf = (entity: SyncEntity) => `data-version:${entity}`;

/** In Redis, so that every API notices what one of them has synced. */
@Injectable()
export class RedisDataVersions extends DataVersions {
  constructor(private readonly redis: RedisService) {
    super();
  }

  /** Random and not a counter, which would begin again after Redis has lost its data. */
  async renew(entity: SyncEntity): Promise<void> {
    // While disconnected, the client would queue the command until Redis comes back.
    if (this.redis.status !== 'ready') {
      throw new Error(`The Redis connection is ${this.redis.status}`);
    }
    await this.redis.set(keyOf(entity), randomUUID());
  }

  async read(entities: readonly SyncEntity[]): Promise<string | undefined> {
    if (this.redis.status !== 'ready') {
      return undefined;
    }
    const versions = await this.redis.mget(entities.map(keyOf));
    return versions.map((version) => version ?? '-').join();
  }
}
