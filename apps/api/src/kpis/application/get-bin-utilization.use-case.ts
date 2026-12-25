import { Injectable } from '@nestjs/common';

import { type Utilization, utilizationOf } from '../domain/bin-utilization';
import { StorageFigures } from '../ports/storage-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery } from './kpi-answers';

export interface StorageTypeUtilization extends Utilization {
  /** Every warehouse has storage types of its own, which can have the same code. */
  readonly warehouseCode: string;
  readonly storageTypeCode: string;
}

export interface BinUtilization extends Utilization {
  readonly byStorageType: readonly StorageTypeUtilization[];
}

/** How full is the warehouse? */
@Injectable()
export class GetBinUtilizationUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly storage: StorageFigures,
  ) {}

  execute(query: KpiQuery): Promise<KpiAnswer<BinUtilization>> {
    return this.answers.answer(
      { name: 'bin-utilization', entities: ['storageBins', 'physicalStock'] },
      query,
      async ({ warehouseCodes }) => {
        const counts = await this.storage.countBins(warehouseCodes);
        return {
          ...utilizationOf(counts),
          byStorageType: counts.map(({ warehouseCode, storageTypeCode, ...count }) => ({
            warehouseCode,
            storageTypeCode,
            ...utilizationOf([count]),
          })),
        };
      },
    );
  }
}
