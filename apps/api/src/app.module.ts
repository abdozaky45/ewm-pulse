import { type DynamicModule, Module } from '@nestjs/common';

import type { AppConfig } from './shared/config/app-config';
import { SharedModule } from './shared/shared.module';

@Module({})
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return { module: AppModule, imports: [SharedModule.register(config)] };
  }
}
