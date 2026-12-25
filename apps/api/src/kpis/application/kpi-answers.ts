import { Injectable } from '@nestjs/common';

import { Clock } from '../../shared/clock/clock';
import { AppConfig } from '../../shared/config/app-config';
import { Errors } from '../../shared/errors/errors';
import { localTimeOf } from '../../shared/time/local-time';
import { DataVersions, type Freshness, GetFreshnessUseCase, type SyncEntity } from '../../sync';
import { WarehouseDirectory } from '../../warehouses';
import {
  type RangePreset,
  type RangeRequest,
  resolveRange,
  type TimeRange,
} from '../domain/time-range';
import { KpiCache } from '../ports/kpi-cache.port';

/** What every KPI can be asked for. */
export interface KpiQuery extends RangeRequest {
  /** `undefined` for all warehouses. */
  readonly warehouseCode?: string | undefined;
  readonly timeZone?: string | undefined;
}

export interface KpiDefinition {
  readonly name: string;
  /** Whose data it is made from. */
  readonly entities: readonly Exclude<SyncEntity, 'warehouses'>[];
  readonly defaultPreset?: RangePreset;
  /** Whatever else changes the answer. */
  readonly options?: Readonly<Record<string, string | number | undefined>>;
  /** Throws when the KPI can't be calculated for such a range. */
  readonly checkRange?: (range: TimeRange) => void;
}

/** What to calculate a KPI for. */
export interface KpiScope {
  readonly warehouseCodes: readonly string[];
  readonly range: TimeRange;
  readonly now: Date;
}

export type KpiAnswer<T> = T & {
  /** Our data is at least as recent as this. `null` when some of it was never synced. */
  readonly asOf: Date | null;
  /** Whether that is longer ago than it should be. */
  readonly stale: boolean;
  /** Whose clocks say when a day begins. */
  readonly timeZone: string;
};

interface Kept<T> {
  readonly figures: T;
  readonly freshness: Freshness;
}

/** What all KPIs have in common: which warehouses and which time, how recent the data is, and the cache. */
@Injectable()
export class KpiAnswers {
  constructor(
    private readonly warehouses: WarehouseDirectory,
    private readonly getFreshness: GetFreshnessUseCase,
    private readonly versions: DataVersions,
    private readonly cache: KpiCache,
    private readonly clock: Clock,
    private readonly config: AppConfig,
  ) {}

  /** @throws when a parameter is wrong, or when there is no such warehouse. */
  async answer<T extends object>(
    kpi: KpiDefinition,
    query: KpiQuery,
    calculate: (scope: KpiScope) => Promise<T>,
  ): Promise<KpiAnswer<T>> {
    const now = this.clock.now();
    const timeZone = query.timeZone ?? this.config.timeZone;
    const { defaultPreset = 'last7Days' } = kpi;
    const range = resolveRange(query, { now, timeZone, defaultPreset });
    kpi.checkRange?.(range);

    // Before reading any data. Data that arrives while we calculate then belongs to the next version.
    const version = await this.versions.read(['warehouses', ...kpi.entities]);
    // The day is there because the presets begin with one. Without it, "today" would be wrong after midnight.
    const { date: today } = localTimeOf(now, timeZone);
    const { warehouseCode, preset, from, to } = query;
    const question = [kpi.name, kpi.options, warehouseCode, preset, from, to, timeZone, today];
    const key = version && JSON.stringify([...question, version]);

    const kept = key ? await this.cache.find<Kept<T>>(key) : undefined;
    const { figures, freshness } =
      kept ?? (await this.calculate(kpi, query, { range, now }, calculate));
    if (key && !kept) {
      await this.cache.keep(key, { figures, freshness });
    }

    const { asOf, lateAfter } = freshness;
    return { ...figures, asOf, stale: lateAfter === null || now > lateAfter, timeZone };
  }

  private async calculate<T>(
    { entities }: KpiDefinition,
    { warehouseCode }: KpiQuery,
    time: Omit<KpiScope, 'warehouseCodes'>,
    calculate: (scope: KpiScope) => Promise<T>,
  ): Promise<Kept<T>> {
    const all = await this.warehouses.listCodes();
    if (warehouseCode !== undefined && !all.includes(warehouseCode)) {
      throw Errors.notFound('There is no such warehouse.', { code: 'WAREHOUSE_NOT_FOUND' });
    }
    const warehouseCodes = warehouseCode === undefined ? all : [warehouseCode];

    // Before the figures, so that they are never older than we say.
    const freshness = await this.getFreshness.execute({ entities, warehouseCodes });
    return { freshness, figures: await calculate({ ...time, warehouseCodes }) };
  }
}
