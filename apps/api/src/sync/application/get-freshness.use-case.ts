import { Injectable } from '@nestjs/common';

import { Clock } from '../../shared/clock/clock';
import { AppConfig } from '../../shared/config/app-config';
import { type Freshness, freshnessOf, reportHealth } from '../domain/sync-health';
import type { SyncEntity } from '../domain/sync-run';
import { SyncRunRepository } from '../ports/sync-run.repository.port';

export interface FreshnessQuestion {
  readonly entities: readonly Exclude<SyncEntity, 'warehouses'>[];
  readonly warehouseCodes: readonly string[];
}

/** How recent the data of some entities is, for whoever shows something that was made from it. */
@Injectable()
export class GetFreshnessUseCase {
  constructor(
    private readonly runs: SyncRunRepository,
    private readonly clock: Clock,
    private readonly config: AppConfig,
  ) {}

  async execute({ entities, warehouseCodes }: FreshnessQuestion): Promise<Freshness> {
    const latestRuns = await this.runs.findLatest();
    const now = this.clock.now();

    return freshnessOf(
      entities.map((entity) => {
        const everyMs = this.config.sync.everyMs[entity];
        const runs = latestRuns.filter((run) => run.entity === entity);
        const report = reportHealth({ latestRuns: runs, warehouseCodes, everyMs, now });
        return { lastSuccessAt: report.lastSuccessAt, everyMs };
      }),
    );
  }
}
