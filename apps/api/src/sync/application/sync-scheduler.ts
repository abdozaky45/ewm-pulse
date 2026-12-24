import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';

import { AppConfig } from '../../shared/config/app-config';
import { SYNC_ENTITIES } from '../domain/sync-run';
import { QueuePort } from '../ports/queue.port';
import { SyncEntityUseCase } from './sync-entity.use-case';

/** Keeps every entity in sync from the moment the API has started. */
@Injectable()
export class SyncScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(SyncScheduler.name);

  constructor(
    private readonly queue: QueuePort,
    private readonly syncEntity: SyncEntityUseCase,
    private readonly config: AppConfig,
  ) {}

  onApplicationBootstrap(): void {
    const { isEnabled, everyMs } = this.config.sync;
    if (!isEnabled) {
      this.logger.log('The background sync is off');
      return;
    }
    this.queue.start(
      SYNC_ENTITIES.map((entity) => ({ job: { entity, mode: 'delta' }, everyMs: everyMs[entity] })),
      (job, signal) => this.syncEntity.execute(job, signal),
    );
  }
}
