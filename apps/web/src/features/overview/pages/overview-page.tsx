import { DeliveriesByDueDateCard } from '@/features/deliveries';
import { useFilters } from '@/features/filters';
import { TaskAgingCard, ThroughputCard } from '@/features/warehouse-tasks';
import { PageHeader } from '@/shared/ui/page-header';

import { OverviewTiles } from '../components/overview-tiles';

export function OverviewPage() {
  const { warehouseCode, range } = useFilters();

  return (
    <>
      <PageHeader title="Overview" description="How the warehouse is doing right now." />
      <div className="space-y-6">
        <OverviewTiles warehouseCode={warehouseCode} range={range} />
        {/* Always the last week, so that this page looks the same every day. The page about tasks has the range. */}
        <ThroughputCard
          warehouseCode={warehouseCode}
          range={{ preset: 'last7Days' }}
          bucket="day"
        />
        <div className="grid gap-6 xl:grid-cols-2">
          <TaskAgingCard warehouseCode={warehouseCode} />
          <DeliveriesByDueDateCard warehouseCode={warehouseCode} />
        </div>
      </div>
    </>
  );
}
