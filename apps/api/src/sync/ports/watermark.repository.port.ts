import type { SyncEntity } from '../domain/sync-run';
import type { Watermark } from '../domain/watermark';

export interface WatermarkKey {
  /** A watermark from another system is as good as none. */
  readonly adapter: string;
  readonly entity: SyncEntity;
  readonly warehouseCode: string;
}

export abstract class WatermarkRepository {
  abstract find(key: WatermarkKey): Promise<Watermark | undefined>;
  abstract save(key: WatermarkKey, watermark: Watermark): Promise<void>;
}
