import type { Filters } from '@/features/filters';
import { KpiTile } from '@/shared/charts/kpi-tile';

import { useDeliveries } from '../api/use-deliveries';
import { DIRECTIONS } from '../lib/directions';

const TEXTS = {
  inbound: { open: 'To be put away', overdue: 'Should have arrived already' },
  outbound: { open: 'To be sent', overdue: 'Should have left already' },
} as const;

/** How many are open, and how many of these are late. */
export function OpenDeliveriesTiles({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  const deliveries = useDeliveries({ warehouseCode });

  return DIRECTIONS.flatMap(({ key }) => [
    <KpiTile
      key={`${key} open`}
      label={`Open ${key} deliveries`}
      query={deliveries}
      value={(data) => data[key].open}
      note={() => ({ text: TEXTS[key].open })}
    />,
    <KpiTile
      key={`${key} overdue`}
      label={`Overdue ${key} deliveries`}
      query={deliveries}
      value={(data) => data[key].overdue}
      note={(data) =>
        data[key].overdue > 0
          ? { text: TEXTS[key].overdue, isWarning: true }
          : { text: 'Nothing is late' }
      }
    />,
  ]);
}
