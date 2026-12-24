import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import type { Watermark } from '../domain/watermark';
import { type WatermarkKey, WatermarkRepository } from '../ports/watermark.repository.port';

@Injectable()
export class PrismaWatermarkRepository extends WatermarkRepository {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  async find(key: WatermarkKey): Promise<Watermark | undefined> {
    const row = await this.database.client.syncWatermark.findFirst({
      where: { ...key },
      select: { highWaterMark: true, lastFullSyncAt: true },
    });
    return row ?? undefined;
  }

  async save(
    { adapter, entity, warehouseCode }: WatermarkKey,
    { highWaterMark, lastFullSyncAt }: Watermark,
  ): Promise<void> {
    const data = { adapter, highWaterMark, lastFullSyncAt };
    await this.database.client.syncWatermark.upsert({
      where: { entity_warehouseCode: { entity, warehouseCode } },
      create: { entity, warehouseCode, ...data },
      update: data,
    });
  }
}
