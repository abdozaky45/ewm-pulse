import { type DynamicModule, Module } from '@nestjs/common';

import { HealthModule } from './health';
import type { AppConfig } from './shared/config/app-config';
import { SharedModule } from './shared/shared.module';

/** Add each feature's module here, imported from the feature's `index.ts`. */
@Module({ imports: [HealthModule] })
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return { module: AppModule, imports: [SharedModule.register(config)] };
  }
}
