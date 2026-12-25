import { type DynamicModule, Module } from '@nestjs/common';

import { EwmModule } from './ewm';
import { HealthModule } from './health';
import { KpisModule } from './kpis';
import type { AppConfig } from './shared/config/app-config';
import { SharedModule } from './shared/shared.module';
import { SyncModule } from './sync';
import { WarehousesModule } from './warehouses';

/** Add each feature's module here, imported from the feature's `index.ts`. */
@Module({ imports: [HealthModule, EwmModule, SyncModule, WarehousesModule, KpisModule] })
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return { module: AppModule, imports: [SharedModule.register(config)] };
  }
}
