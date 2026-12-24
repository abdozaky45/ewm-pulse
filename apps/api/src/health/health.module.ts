import { Module } from '@nestjs/common';

import { IoredisRedisProbe } from './adapters/ioredis-redis.probe';
import { PrismaDatabaseProbe } from './adapters/prisma-database.probe';
import { CheckReadinessUseCase } from './application/check-readiness.use-case';
import { HealthController } from './controller/health.controller';
import { DatabaseProbe } from './ports/database-probe.port';
import { RedisProbe } from './ports/redis-probe.port';

@Module({
  controllers: [HealthController],
  providers: [
    CheckReadinessUseCase,
    { provide: DatabaseProbe, useClass: PrismaDatabaseProbe },
    { provide: RedisProbe, useClass: IoredisRedisProbe },
  ],
})
export class HealthModule {}
