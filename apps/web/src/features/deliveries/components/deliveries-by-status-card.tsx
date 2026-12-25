import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';

import { useDeliveries } from '../api/use-deliveries';
import { countBoth, DIRECTIONS, hasAny } from '../lib/directions';

/** How far the work on them is. */
export function DeliveriesByStatusCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <BarChartCard
      title="Open deliveries by status"
      description="Right now, by whether the work on them has begun."
      emptyMessage="No open deliveries right now."
      query={useDeliveries({ warehouseCode })}
      rows={rowsOf}
      xKey="group"
      xLabel="Status"
      series={DIRECTIONS}
    />
  );
}

function rowsOf(data: Schemas['DeliveriesDto']) {
  const unknown = countBoth(data, 'Unknown status', ({ byStatus }) => byStatus.unknown);
  const rows = [
    countBoth(data, 'Not started', ({ byStatus }) => byStatus.notStarted),
    countBoth(data, 'Partly done', ({ byStatus }) => byStatus.partial),
    // Rare, so only when there are some.
    ...(hasAny(unknown) ? [unknown] : []),
  ];
  return rows.some(hasAny) ? rows : [];
}
