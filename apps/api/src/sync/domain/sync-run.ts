/** What is synced, each on its own. The order is the one in which people think of a warehouse. */
export const SYNC_ENTITIES = [
  'warehouses',
  'storageTypes',
  'storageBins',
  'warehouseOrders',
  'warehouseTasks',
  'physicalStock',
  'deliveryOrders',
] as const;
export type SyncEntity = (typeof SYNC_ENTITIES)[number];

/** Everything, or only what has changed since the watermark. */
export const SYNC_MODES = ['full', 'delta'] as const;
export type SyncMode = (typeof SYNC_MODES)[number];

export const SYNC_RUN_STATUSES = ['running', 'succeeded', 'failed'] as const;
export type SyncRunStatus = (typeof SYNC_RUN_STATUSES)[number];

export interface SyncCounts {
  /** Received from SAP. */
  readonly fetched: number;
  /** Written, because they were new or had changed. */
  readonly stored: number;
  /** Received, but the same as before. */
  readonly skipped: number;
  /** Marked as deleted, because a full sync did not receive them any more. */
  readonly deleted: number;
}

/** One attempt to bring one entity of one warehouse up to date. */
export interface SyncRun {
  readonly id: string;
  readonly adapter: string;
  readonly entity: SyncEntity;
  readonly mode: SyncMode;
  /** `null` for the list of warehouses, and when it was not known which warehouses there are. */
  readonly warehouseCode: string | null;
  readonly status: SyncRunStatus;
  readonly startedAt: Date;
  readonly finishedAt: Date | null;
  readonly durationMs: number | null;
  /** Can be shown to users. */
  readonly error: string | null;
  /** The same for a program. `null` as well for a run from before there were codes. */
  readonly errorCode: string | null;
  readonly counts: SyncCounts;
}
