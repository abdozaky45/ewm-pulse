import type { Filters } from '@/features/filters';
import { KpiTile } from '@/shared/charts/kpi-tile';
import { t } from '@/shared/i18n';

import { useDeliveries } from '../api/use-deliveries';

const TEXTS = {
  inbound: {
    open: 'deliveries.openInbound',
    openNote: 'deliveries.toPutAway',
    overdue: 'deliveries.overdueInbound',
    overdueNote: 'deliveries.shouldBeHere',
  },
  outbound: {
    open: 'deliveries.openOutbound',
    openNote: 'deliveries.toSend',
    overdue: 'deliveries.overdueOutbound',
    overdueNote: 'deliveries.shouldHaveLeft',
  },
} as const;

/** How many are open, and how many of these are late. */
export function OpenDeliveriesTiles({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  const deliveries = useDeliveries({ warehouseCode });

  return (['inbound', 'outbound'] as const).flatMap((key) => [
    <KpiTile
      key={`${key} open`}
      label={t(TEXTS[key].open)}
      query={deliveries}
      value={(data) => data[key].open}
      note={() => ({ text: t(TEXTS[key].openNote) })}
    />,
    <KpiTile
      key={`${key} overdue`}
      label={t(TEXTS[key].overdue)}
      query={deliveries}
      value={(data) => data[key].overdue}
      note={(data) =>
        data[key].overdue > 0
          ? { text: t(TEXTS[key].overdueNote), isWarning: true }
          : { text: t('deliveries.nothingLate') }
      }
    />,
  ]);
}
