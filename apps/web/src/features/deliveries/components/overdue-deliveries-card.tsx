import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { t } from '@/shared/i18n';
import { formatGroup } from '@/shared/lib/format';

import { useDeliveries } from '../api/use-deliveries';
import { countBoth, directionSeries, hasAny } from '../lib/directions';

/** How late the late ones are. */
export function OverdueDeliveriesCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <BarChartCard
      title={t('overdueByAge.title')}
      description={t('overdueByAge.description')}
      emptyMessage={t('overdueByAge.empty')}
      query={useDeliveries({ warehouseCode })}
      rows={rowsOf}
      xKey="group"
      xLabel={t('overdueByAge.overdueFor')}
      series={directionSeries()}
    />
  );
}

function rowsOf(data: Schemas['DeliveriesDto']) {
  const rows = data.inbound.overdueByDays.map(({ fromDays, toDays }) =>
    countBoth(
      data,
      formatGroup(fromDays, toDays, 'days'),
      ({ overdueByDays }) => overdueByDays.find((group) => group.fromDays === fromDays)?.count ?? 0,
    ),
  );
  return rows.some(hasAny) ? rows : [];
}
