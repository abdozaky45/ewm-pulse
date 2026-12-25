import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { RankedBarsCard } from '@/shared/charts/ranked-bars-card';
import { t } from '@/shared/i18n';
import { formatNumber, formatPercent } from '@/shared/lib/format';

import { useBinUtilization } from '../api/use-bin-utilization';

/** Where the warehouse is full, and where there is space. */
export function StorageTypeUtilizationCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <RankedBarsCard
      title={t('utilization.title')}
      description={t('utilization.description')}
      emptyMessage={t('utilization.empty')}
      query={useBinUtilization({ warehouseCode })}
      rows={(data) => rowsOf(data, { hasOneWarehouse: warehouseCode !== undefined })}
      columns={[
        { label: t('utilization.storageType'), value: ({ label }) => label },
        {
          label: t('utilization.occupied'),
          value: ({ occupiedBins }) => formatNumber(occupiedBins),
        },
        { label: t('utilization.bins'), value: ({ totalBins }) => formatNumber(totalBins) },
        {
          label: t('utilization.percent'),
          value: ({ percent }) => (percent === null ? '–' : formatPercent(percent)),
        },
      ]}
    />
  );
}

function rowsOf(
  { byStorageType }: Schemas['BinUtilizationDto'],
  { hasOneWarehouse }: { hasOneWarehouse: boolean },
) {
  return byStorageType
    .map((row) => {
      const { warehouseCode, storageTypeCode, occupiedBins, totalBins } = row;
      return {
        ...row,
        key: `${warehouseCode} ${storageTypeCode}`,
        // Another warehouse can have the same code.
        label: hasOneWarehouse ? storageTypeCode : `${warehouseCode} · ${storageTypeCode}`,
        detail: t('utilization.binsOf', { occupied: occupiedBins, total: totalBins }),
      };
    })
    .toSorted((a, b) => (b.percent ?? -1) - (a.percent ?? -1) || a.key.localeCompare(b.key));
}
