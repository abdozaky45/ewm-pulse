import type { Schemas } from '@ewm-pulse/contracts';

import { type Filters, labelOf, useFilterSearch } from '@/features/filters';
import { type KpiNote, KpiTile } from '@/shared/charts/kpi-tile';
import { t } from '@/shared/i18n';
import { formatPercent, zoneName } from '@/shared/lib/format';

import { useOverview } from '../api/use-overview';

/** Every number of the overview. Each one leads to the page that says more. */
export function OverviewTiles(filters: Filters) {
  const query = useOverview(filters);
  const search = useFilterSearch();
  const tasks = { query, to: { pathname: '/warehouse-tasks', search } };
  const deliveries = { query, to: { pathname: '/deliveries', search } };

  return (
    <section aria-label={t('card.keyFigures')} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile
        {...tasks}
        label={t('overview.openTasks')}
        value={({ openTasks }) => openTasks.total}
        note={() => ({ text: t('overview.rightNow') })}
      />
      <KpiTile
        {...tasks}
        label={t('overview.confirmedToday')}
        value={({ tasksConfirmedToday }) => tasksConfirmedToday}
        note={({ timeZone }) => ({
          text: t('overview.sinceMidnight', { zone: zoneName(timeZone) }),
        })}
      />
      <KpiTile
        {...tasks}
        label={t('overview.confirmedIn24Hours')}
        value={({ throughput }) => throughput.last24Hours}
        trend={({ throughput }) => ({
          change: throughput.changePercent,
          period: t('overview.vsDayBefore'),
          goodWhen: 'up',
        })}
      />
      <KpiTile
        {...tasks}
        label={t('overview.canceledTasks')}
        value={({ canceledTasks }) => canceledTasks.percent}
        format={formatPercent}
        note={({ canceledTasks: { canceled, confirmed } }) => ({
          text: t('overview.canceledOf', {
            canceled,
            total: canceled + confirmed,
            range: labelOf(filters.range),
          }),
        })}
      />
      <KpiTile
        {...tasks}
        label={t('overview.openOrders')}
        value={({ openWarehouseOrders }) => openWarehouseOrders.total}
        note={({ openWarehouseOrders }) => ({ text: describeOrders(openWarehouseOrders) })}
      />
      <KpiTile
        query={query}
        to={{ pathname: '/stock', search }}
        label={t('overview.binsInUse')}
        value={({ binUtilization }) => binUtilization.percent}
        format={formatPercent}
        note={({ binUtilization: { occupiedBins, totalBins } }) => ({
          text: t('overview.binsOf', { occupied: occupiedBins, total: totalBins }),
        })}
      />
      <KpiTile
        {...deliveries}
        label={t('deliveries.openInbound')}
        value={({ openDeliveries }) => openDeliveries.inbound.open}
        note={({ openDeliveries }) => describeOverdue(openDeliveries.inbound)}
      />
      <KpiTile
        {...deliveries}
        label={t('deliveries.openOutbound')}
        value={({ openDeliveries }) => openDeliveries.outbound.open}
        note={({ openDeliveries }) => describeOverdue(openDeliveries.outbound)}
      />
    </section>
  );
}

function describeOrders({ inProcess, unknown }: Schemas['OpenWarehouseOrdersDto']): string {
  return unknown > 0
    ? t('overview.ordersInProcessAndUnknown', { inProcess, unknown })
    : t('overview.ordersInProcess', { inProcess });
}

function describeOverdue({ overdue }: Schemas['OpenDeliveriesSummaryDto']): KpiNote {
  return overdue > 0
    ? { text: t('overview.overdue', { count: overdue }), isWarning: true }
    : { text: t('overview.noneOverdue') };
}
