import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';

import { useDeliveries } from '../api/use-deliveries';
import { countBoth, DIRECTIONS, hasAny } from '../lib/directions';

/** What still has to come in or go out, and what is late. */
export function DeliveriesByDueDateCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return (
    <BarChartCard
      title="Open deliveries by due date"
      description="Right now. Inbound ones are due when they should arrive, outbound ones when they should leave."
      emptyMessage="No open deliveries right now."
      query={useDeliveries({ warehouseCode })}
      rows={rowsOf}
      xKey="group"
      xLabel="Due"
      series={DIRECTIONS}
    />
  );
}

function rowsOf(data: Schemas['DeliveriesDto']) {
  const withoutDate = countBoth(data, 'No date', (deliveries) => deliveries.withoutDate);
  const rows = [
    countBoth(data, 'Overdue', ({ overdue }) => overdue),
    countBoth(data, 'Not due yet', ({ notDue }) => notDue),
    // Rare, so only when there are some.
    ...(hasAny(withoutDate) ? [withoutDate] : []),
  ];
  return rows.some(hasAny) ? rows : [];
}
