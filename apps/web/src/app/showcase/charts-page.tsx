import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { DURATION } from '@/shared/charts/chart-measure';
import { KpiTile } from '@/shared/charts/kpi-tile';
import { LineChartCard } from '@/shared/charts/line-chart-card';
import { RankedBarsCard } from '@/shared/charts/ranked-bars-card';
import {
  CALENDAR,
  formatDay,
  formatNumber,
  formatPercent,
  formatWeekday,
} from '@/shared/lib/format';
import { PageHeader } from '@/shared/ui/page-header';

import { queries, type Sample } from './sample-data';

const STATES = Object.entries(queries);

const daily = {
  rows: ({ days }: Sample) => days,
  xKey: 'day',
  xLabel: 'Day',
  hasTimeAxis: true,
  formatX: (day: string) => formatDay(day, CALENDAR),
  formatXLong: (day: string) => formatWeekday(day, CALENDAR),
  series: [
    { key: 'created', label: 'Created' },
    { key: 'confirmed', label: 'Confirmed' },
  ],
} as const;

/** Every chart component in every state, with sample data. The route exists only in development. */
export function ChartsPage() {
  return (
    <>
      <PageHeader title="Chart showcase" description="Sample data. Only in development." />
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiTile
            label="Open tasks"
            query={queries.loaded}
            value={() => 1_284}
            trend={() => ({ change: 4.2, period: 'vs yesterday', goodWhen: 'down' })}
            to="/warehouse-tasks"
          />
          <KpiTile
            label="Tasks confirmed"
            query={queries.stale}
            value={() => 12_940}
            trend={() => ({ change: 11.8, period: 'vs last week', goodWhen: 'up' })}
          />
          <KpiTile
            label="Bins in use"
            query={queries.updating}
            value={() => 87.4}
            format={formatPercent}
            note={() => ({ text: '1,748 of 2,000 bins' })}
          />
          <KpiTile
            label="Late deliveries"
            query={queries.loaded}
            value={() => 12}
            note={() => ({ text: '3 overdue', isWarning: true })}
          />
          <KpiTile label="Loading" query={queries.loading} value={() => 0} />
          <KpiTile label="Error" query={queries.failed} value={() => 0} to="/deliveries" />
          <KpiTile
            label="Not synced"
            query={queries.notSynced}
            value={() => 0}
            note={() => ({ text: 'Never shown' })}
          />
          <KpiTile
            label="Nothing to divide"
            query={queries.empty}
            value={() => null}
            trend={() => ({ change: null, period: 'vs yesterday', goodWhen: 'up' })}
          />
        </section>
        <section className="grid gap-6 xl:grid-cols-2">
          <BarChartCard
            {...daily}
            title="Bars on top of each other"
            query={queries.loaded}
            stacked
          />
          <BarChartCard {...daily} title="Bars side by side" query={queries.loaded} />
          <LineChartCard
            {...daily}
            title="Lines with durations"
            description="A gap where there is no value, and a dot for a value between two gaps"
            query={queries.loaded}
            measure={DURATION}
          />
          <RankedBarsCard
            title="Ranked bars"
            query={queries.loaded}
            rows={({ storageTypes }) => storageTypes}
            columns={[
              { label: 'Storage type', value: ({ label }) => label },
              { label: 'Occupied', value: ({ occupied }) => formatNumber(occupied) },
              { label: 'Empty', value: ({ empty }) => formatNumber(empty) },
            ]}
          />
          {STATES.map(([state, query]) => (
            <LineChartCard
              key={state}
              {...daily}
              title={`Lines, ${state}`}
              query={query}
              emptyMessage="No tasks in this period."
            />
          ))}
        </section>
      </div>
    </>
  );
}
