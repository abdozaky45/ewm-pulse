import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { t } from '@/shared/i18n';

import { useDeliveries } from '../api/use-deliveries';
import { countBoth, directionSeries, hasAny } from '../lib/directions';

/** How far the work on them is. */
export function DeliveriesByStatusCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <BarChartCard
      title={t('deliveriesByStatus.title')}
      description={t('deliveriesByStatus.description')}
      emptyMessage={t('deliveries.noneOpen')}
      query={useDeliveries({ warehouseCode })}
      rows={rowsOf}
      xKey="group"
      xLabel={t('deliveriesByStatus.status')}
      series={directionSeries()}
    />
  );
}

function rowsOf(data: Schemas['DeliveriesDto']) {
  const unknown = countBoth(
    data,
    t('deliveriesByStatus.unknown'),
    ({ byStatus }) => byStatus.unknown,
  );
  const rows = [
    countBoth(data, t('deliveriesByStatus.notStarted'), ({ byStatus }) => byStatus.notStarted),
    countBoth(data, t('deliveriesByStatus.partial'), ({ byStatus }) => byStatus.partial),
    // Rare, so only when there are some.
    ...(hasAny(unknown) ? [unknown] : []),
  ];
  return rows.some(hasAny) ? rows : [];
}
