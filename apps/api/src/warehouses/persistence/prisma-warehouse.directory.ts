import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import { WarehouseDirectory } from '../ports/warehouse-directory.port';

@Injectable()
export class PrismaWarehouseDirectory extends WarehouseDirectory {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  async listCodes(): Promise<string[]> {
    const rows = await this.database.client.warehouse.findMany({
      where: { deletedAt: null },
      select: { warehouseCode: true },
      orderBy: { warehouseCode: 'asc' },
    });
    return rows.map(({ warehouseCode }) => warehouseCode);
  }
}
