import type { Filters } from '@/features/filters';
import { KpiTile } from '@/shared/charts/kpi-tile';
import { t } from '@/shared/i18n';
import { formatPercent } from '@/shared/lib/format';

import { useBinUtilization } from '../api/use-bin-utilization';

/** How full the whole warehouse is. */
export function BinUtilizationTile({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <KpiTile
      label={t('stock.binsInUse')}
      query={useBinUtilization({ warehouseCode })}
      value={({ percent }) => percent}
      format={formatPercent}
      note={({ occupiedBins, totalBins }) => ({
        text: t('stock.binsWithStock', { occupied: occupiedBins, total: totalBins }),
      })}
    />
  );
}
