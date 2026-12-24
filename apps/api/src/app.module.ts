import { type DynamicModule, Module } from '@nestjs/common';

import type { AppConfig } from './shared/config/app-config';
import { ConfigModule } from './shared/config/config.module';
import { DatabaseModule } from './shared/database/database.module';
import { LoggingModule } from './shared/logging/logging.module';
import { RedisModule } from './shared/redis/redis.module';

@Module({})
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [ConfigModule.register(config), LoggingModule, DatabaseModule, RedisModule],
    };
  }
}
