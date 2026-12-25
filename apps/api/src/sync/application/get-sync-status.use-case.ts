import { Injectable } from '@nestjs/common';

import { Clock } from '../../shared/clock/clock';
import { AppConfig } from '../../shared/config/app-config';
import { reportHealth, type SyncFailure, type SyncHealth } from '../domain/sync-health';
import { SYNC_ENTITIES, type SyncEntity } from '../domain/sync-run';
import { RecordStores } from '../ports/record-stores.port';
import { SyncRunRepository } from '../ports/sync-run.repository.port';

export interface EntitySyncStatus {
  readonly entity: SyncEntity;
  readonly health: SyncHealth;
  readonly isRunning: boolean;
  readonly lastSuccessAt: Date | null;
  readonly lastAttemptAt: Date | null;
  readonly lagSeconds: number | null;
  readonly intervalSeconds: number;
  /** What SAP still has. */
  readonly recordCount: number;
  readonly failures: readonly SyncFailure[];
}

export interface SyncStatus {
  /** Whether this API syncs in the background. */
  readonly isEnabled: boolean;
  readonly isManualTriggerEnabled: boolean;
  /** Of the warehouses. */
  readonly timeZone: string;
  readonly entities: readonly EntitySyncStatus[];
}

/** How recent our copy of the data is. */
@Injectable()
export class GetSyncStatusUseCase {
  constructor(
    private readonly runs: SyncRunRepository,
    private readonly stores: RecordStores,
    private readonly clock: Clock,
    private readonly config: AppConfig,
  ) {}

  async execute(): Promise<SyncStatus> {
    const { isEnabled, isManualTriggerEnabled, everyMs } = this.config.sync;
    const [warehouseCodes, latestRuns, counts] = await Promise.all([
      this.stores.warehouses.listCodes(),
      this.runs.findLatest(),
      Promise.all(SYNC_ENTITIES.map((entity) => this.stores[entity].count())),
    ]);
    const now = this.clock.now();

    return {
      isEnabled,
      isManualTriggerEnabled,
      timeZone: this.config.timeZone,
      entities: SYNC_ENTITIES.map((entity, index) => {
        const { lagMs, ...report } = reportHealth({
          latestRuns: latestRuns.filter((run) => run.entity === entity),
          warehouseCodes: entity === 'warehouses' ? [null] : warehouseCodes,
          everyMs: everyMs[entity],
          now,
        });
        return {
          entity,
          ...report,
          lagSeconds: lagMs === null ? null : Math.round(lagMs / 1000),
          intervalSeconds: everyMs[entity] / 1000,
          recordCount: counts[index] ?? 0,
        };
      }),
    };
  }
}
