import { useFilters } from '@/features/filters';
import { PageHeader } from '@/shared/ui/page-header';

import { CycleTimeChartCard } from '../components/cycle-time-chart-card';
import { CycleTimeTableCard } from '../components/cycle-time-table-card';
import { FilteredThroughputCard } from '../components/filtered-throughput-card';
import { TaskAgingCard } from '../components/task-aging-card';

export function WarehouseTasksPage() {
  const { warehouseCode, range } = useFilters();
  const filters = { warehouseCode, range };

  return (
    <>
      <PageHeader
        title="Warehouse Tasks"
        description="How much work gets done, what is waiting, and how long it takes."
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="min-w-0 xl:col-span-2">
          <FilteredThroughputCard {...filters} />
        </div>
        <TaskAgingCard warehouseCode={warehouseCode} />
        <CycleTimeTableCard {...filters} />
        <CycleTimeChartCard {...filters} figure="medianSeconds" />
        <CycleTimeChartCard {...filters} figure="p90Seconds" />
      </div>
    </>
  );
}
