import { Injectable } from '@nestjs/common';

import { RedisService } from '../../shared/redis/redis.service';
import { RedisProbe } from '../ports/redis-probe.port';

@Injectable()
export class IoredisRedisProbe extends RedisProbe {
  constructor(private readonly redis: RedisService) {
    super();
  }

  async check(): Promise<void> {
    // While disconnected, the client would queue the command until Redis comes back.
    if (this.redis.status !== 'ready') {
      throw new Error(`The Redis connection is ${this.redis.status}`);
    }
    await this.redis.ping();
  }
}
