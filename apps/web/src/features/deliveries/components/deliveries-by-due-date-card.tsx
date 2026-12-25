import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { t } from '@/shared/i18n';

import { useDeliveries } from '../api/use-deliveries';
import { countBoth, directionSeries, hasAny } from '../lib/directions';

/** What still has to come in or go out, and what is late. */
export function DeliveriesByDueDateCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <BarChartCard
      title={t('deliveriesByDue.title')}
      description={t('deliveriesByDue.description')}
      emptyMessage={t('deliveries.noneOpen')}
      query={useDeliveries({ warehouseCode })}
      rows={rowsOf}
      xKey="group"
      xLabel={t('deliveriesByDue.due')}
      series={directionSeries()}
    />
  );
}

function rowsOf(data: Schemas['DeliveriesDto']) {
  const withoutDate = countBoth(
    data,
    t('deliveriesByDue.withoutDate'),
    (deliveries) => deliveries.withoutDate,
  );
  const rows = [
    countBoth(data, t('deliveriesByDue.overdue'), ({ overdue }) => overdue),
    countBoth(data, t('deliveriesByDue.notDue'), ({ notDue }) => notDue),
    // Rare, so only when there are some.
    ...(hasAny(withoutDate) ? [withoutDate] : []),
  ];
  return rows.some(hasAny) ? rows : [];
}
