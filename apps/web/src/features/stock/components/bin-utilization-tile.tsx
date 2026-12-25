import type { Filters } from '@/features/filters';
import { KpiTile } from '@/shared/charts/kpi-tile';
import { formatNumber, formatPercent } from '@/shared/lib/format';

import { useBinUtilization } from '../api/use-bin-utilization';

/** How full the whole warehouse is. */
export function BinUtilizationTile({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <KpiTile
      label="Bins in use"
      query={useBinUtilization({ warehouseCode })}
      value={({ percent }) => percent}
      format={formatPercent}
      note={({ occupiedBins, totalBins }) => ({
        text: `${formatNumber(occupiedBins)} of ${formatNumber(totalBins)} bins have stock in them`,
      })}
    />
  );
}
