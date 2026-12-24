import { ApiError } from '@/shared/api/api-error';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { KpiTile } from '@/shared/charts/kpi-tile';
import { LineChartCard } from '@/shared/charts/line-chart-card';
import { PageHeader } from '@/shared/ui/page-header';

import { dailyTasks, storageTypes } from './sample-data';

const dayFormat = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const formatDay = (day: string) => dayFormat.format(new Date(day));

const sampleError = new ApiError('Something went wrong on our side.', {
  code: 'INTERNAL_ERROR',
  status: 500,
  requestId: 'sample-request-id',
});
const nothing = () => undefined;

/** Every chart component in every state, with sample data. The route exists only in development. */
export function ChartsPage() {
  return (
    <>
      <PageHeader title="Chart showcase" description="Sample data. Only in development." />
      <div className="space-y-6">
        <section className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <KpiTile
            label="Open tasks"
            value={1_284}
            trend={{ change: 0.042, period: 'vs yesterday', goodWhen: 'down' }}
            onRetry={nothing}
          />
          <KpiTile
            label="Tasks confirmed"
            value={12_940}
            trend={{ change: 0.118, period: 'vs last week', goodWhen: 'up' }}
            onRetry={nothing}
          />
          <KpiTile
            label="Bins in use"
            value={0.874}
            format={(value) => `${(value * 100).toFixed(1)}%`}
            trend={{ change: 0, period: 'vs yesterday', goodWhen: 'down' }}
            onRetry={nothing}
          />
          <KpiTile label="Late deliveries" value={undefined} onRetry={nothing} />
        </section>
        <section className="grid gap-6 xl:grid-cols-2">
          <LineChartCard
            title="Warehouse tasks per day"
            description="Created and confirmed"
            data={dailyTasks}
            xKey="day"
            formatX={formatDay}
            series={[
              { key: 'created', label: 'Created' },
              { key: 'confirmed', label: 'Confirmed' },
            ]}
            onRetry={nothing}
          />
          <BarChartCard
            title="Bins by storage type"
            data={storageTypes}
            xKey="name"
            series={[
              { key: 'occupied', label: 'Occupied' },
              { key: 'empty', label: 'Empty' },
            ]}
            onRetry={nothing}
          />
          <BarChartCard
            title="Occupied bins"
            description="One series, so no legend"
            data={storageTypes}
            xKey="name"
            series={[{ key: 'occupied', label: 'Occupied' }]}
            onRetry={nothing}
          />
          <LineChartCard
            title="Loading"
            data={undefined as typeof dailyTasks | undefined}
            xKey="day"
            series={[{ key: 'created', label: 'Created' }]}
            onRetry={nothing}
          />
          <LineChartCard
            title="Empty"
            data={dailyTasks.slice(0, 0)}
            xKey="day"
            series={[{ key: 'created', label: 'Created' }]}
            onRetry={nothing}
          />
          <LineChartCard
            title="Error"
            data={undefined as typeof dailyTasks | undefined}
            error={sampleError}
            xKey="day"
            series={[{ key: 'created', label: 'Created' }]}
            onRetry={nothing}
          />
        </section>
      </div>
    </>
  );
}
