import type { Schemas } from '@ewm-pulse/contracts';

import { type Filters, labelOf, useFilterSearch } from '@/features/filters';
import { type KpiNote, KpiTile } from '@/shared/charts/kpi-tile';
import { formatNumber, formatPercent, zoneName } from '@/shared/lib/format';

import { useOverview } from '../api/use-overview';

/** Every number of the overview. Each one leads to the page that says more. */
export function OverviewTiles(filters: Filters) {
  const query = useOverview(filters);
  const search = useFilterSearch();
  const tasks = { query, to: { pathname: '/warehouse-tasks', search } };
  const deliveries = { query, to: { pathname: '/deliveries', search } };

  return (
    <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiTile
        {...tasks}
        label="Open tasks"
        value={({ openTasks }) => openTasks.total}
        note={() => ({ text: 'Right now' })}
      />
      <KpiTile
        {...tasks}
        label="Tasks confirmed today"
        value={({ tasksConfirmedToday }) => tasksConfirmedToday}
        note={({ timeZone }) => ({ text: `Since midnight ${zoneName(timeZone)}` })}
      />
      <KpiTile
        {...tasks}
        label="Confirmed in 24 hours"
        value={({ throughput }) => throughput.last24Hours}
        trend={({ throughput }) => ({
          change: throughput.changePercent,
          period: 'vs the day before',
          goodWhen: 'up',
        })}
      />
      <KpiTile
        {...tasks}
        label="Canceled tasks"
        value={({ canceledTasks }) => canceledTasks.percent}
        format={formatPercent}
        note={({ canceledTasks: { canceled, confirmed } }) => ({
          text: `${formatNumber(canceled)} of ${formatNumber(canceled + confirmed)} · ${labelOf(filters.range)}`,
        })}
      />
      <KpiTile
        {...tasks}
        label="Open warehouse orders"
        value={({ openWarehouseOrders }) => openWarehouseOrders.total}
        note={({ openWarehouseOrders }) => ({ text: describeOrders(openWarehouseOrders) })}
      />
      <KpiTile
        query={query}
        to={{ pathname: '/stock', search }}
        label="Bins in use"
        value={({ binUtilization }) => binUtilization.percent}
        format={formatPercent}
        note={({ binUtilization: { occupiedBins, totalBins } }) => ({
          text: `${formatNumber(occupiedBins)} of ${formatNumber(totalBins)} bins`,
        })}
      />
      <KpiTile
        {...deliveries}
        label="Open inbound deliveries"
        value={({ openDeliveries }) => openDeliveries.inbound.open}
        note={({ openDeliveries }) => describeOverdue(openDeliveries.inbound)}
      />
      <KpiTile
        {...deliveries}
        label="Open outbound deliveries"
        value={({ openDeliveries }) => openDeliveries.outbound.open}
        note={({ openDeliveries }) => describeOverdue(openDeliveries.outbound)}
      />
    </section>
  );
}

function describeOrders({ inProcess, unknown }: Schemas['OpenWarehouseOrdersDto']): string {
  const parts = [`${formatNumber(inProcess)} in process`];
  if (unknown > 0) {
    parts.push(`${formatNumber(unknown)} with an unknown status`);
  }
  return parts.join(', ');
}

function describeOverdue({ overdue }: Schemas['OpenDeliveriesSummaryDto']): KpiNote {
  return overdue > 0
    ? { text: `${formatNumber(overdue)} overdue`, isWarning: true }
    : { text: 'None is overdue' };
}
