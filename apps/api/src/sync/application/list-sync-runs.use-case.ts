import { Injectable } from '@nestjs/common';

import type { SyncRun } from '../domain/sync-run';
import { type SyncRunFilter, SyncRunRepository } from '../ports/sync-run.repository.port';

export interface ListSyncRunsQuery extends SyncRunFilter {
  /** The first one is 1. */
  readonly page: number;
  readonly pageSize: number;
}

/** The history of runs, the latest first. */
@Injectable()
export class ListSyncRunsUseCase {
  constructor(private readonly runs: SyncRunRepository) {}

  async execute({
    page,
    pageSize,
    ...filter
  }: ListSyncRunsQuery): Promise<{ runs: SyncRun[]; totalItems: number }> {
    const [runs, totalItems] = await Promise.all([
      this.runs.list(filter, { skip: (page - 1) * pageSize, take: pageSize }),
      this.runs.count(filter),
    ]);
    return { runs, totalItems };
  }
}
