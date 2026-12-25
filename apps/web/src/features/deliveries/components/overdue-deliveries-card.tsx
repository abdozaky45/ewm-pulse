import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { formatGroup } from '@/shared/lib/format';

import { useDeliveries } from '../api/use-deliveries';
import { countBoth, DIRECTIONS, hasAny } from '../lib/directions';

/** How late the late ones are. */
export function OverdueDeliveriesCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <BarChartCard
      title="Overdue deliveries by age"
      description="Right now, by the time since they were due."
      emptyMessage="Nothing is overdue right now."
      query={useDeliveries({ warehouseCode })}
      rows={rowsOf}
      xKey="group"
      xLabel="Overdue for"
      series={DIRECTIONS}
    />
  );
}

function rowsOf(data: Schemas['DeliveriesDto']) {
  const rows = data.inbound.overdueByDays.map(({ fromDays, toDays }) =>
    countBoth(
      data,
      formatGroup(fromDays, toDays, toDays === 1 ? 'day' : 'days'),
      ({ overdueByDays }) => overdueByDays.find((group) => group.fromDays === fromDays)?.count ?? 0,
    ),
  );
  return rows.some(hasAny) ? rows : [];
}
