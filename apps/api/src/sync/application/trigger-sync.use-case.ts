import { Injectable } from '@nestjs/common';

import { AppConfig } from '../../shared/config/app-config';
import { Errors } from '../../shared/errors/errors';
import { SYNC_ENTITIES, type SyncEntity, type SyncMode } from '../domain/sync-run';
import { QueuePort } from '../ports/queue.port';

export interface TriggerSyncCommand {
  /** Everything, if left out. */
  readonly entity?: SyncEntity | undefined;
  readonly mode: SyncMode;
}

export interface TriggeredSync {
  readonly queued: readonly SyncEntity[];
  /** Somebody else asked for the same before, and it has not finished yet. */
  readonly alreadyQueued: readonly SyncEntity[];
}

/** Syncs now instead of at the next turn. Doesn't wait for the result. */
@Injectable()
export class TriggerSyncUseCase {
  constructor(
    private readonly queue: QueuePort,
    private readonly config: AppConfig,
  ) {}

  async execute({ entity, mode }: TriggerSyncCommand): Promise<TriggeredSync> {
    if (!this.config.sync.isManualTriggerEnabled) {
      throw Errors.forbidden('A sync cannot be started by hand here.', {
        code: 'SYNC_TRIGGER_DISABLED',
      });
    }

    const queued: SyncEntity[] = [];
    const alreadyQueued: SyncEntity[] = [];
    for (const it of entity ? [entity] : SYNC_ENTITIES) {
      const isNew = await this.queue.add({ entity: it, mode });
      (isNew ? queued : alreadyQueued).push(it);
    }
    return { queued, alreadyQueued };
  }
}
