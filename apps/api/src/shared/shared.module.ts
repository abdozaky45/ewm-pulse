import { type DynamicModule, Module } from '@nestjs/common';

import type { AppConfig } from './config/app-config';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { HttpModule } from './http/http.module';
import { LoggingModule } from './logging/logging.module';
import { RedisModule } from './redis/redis.module';

/** What every feature builds on. */
@Module({})
export class SharedModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: SharedModule,
      imports: [
        ConfigModule.register(config),
        LoggingModule,
        DatabaseModule,
        RedisModule,
        HttpModule,
      ],
    };
  }
}
