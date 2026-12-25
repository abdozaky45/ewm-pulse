import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { RankedBarsCard } from '@/shared/charts/ranked-bars-card';
import { formatNumber, formatPercent } from '@/shared/lib/format';

import { useBinUtilization } from '../api/use-bin-utilization';

/** Where the warehouse is full, and where there is space. */
export function StorageTypeUtilizationCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <RankedBarsCard
      title="Bin utilization by storage type"
      description="Right now, the fullest first. It counts bins, not the space in them."
      emptyMessage="No storage bins have been synced yet."
      query={useBinUtilization({ warehouseCode })}
      rows={(data) => rowsOf(data, { hasOneWarehouse: warehouseCode !== undefined })}
      columns={[
        { label: 'Storage type', value: ({ label }) => label },
        { label: 'Occupied', value: ({ occupiedBins }) => formatNumber(occupiedBins) },
        { label: 'Bins', value: ({ totalBins }) => formatNumber(totalBins) },
        {
          label: 'Utilization',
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
        detail: `${formatNumber(occupiedBins)} of ${formatNumber(totalBins)}`,
      };
    })
    .toSorted((a, b) => (b.percent ?? -1) - (a.percent ?? -1) || a.key.localeCompare(b.key));
}
