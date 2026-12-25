import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { formatDateTime, formatGroup } from '@/shared/lib/format';

import { useTaskAging } from '../api/use-task-aging';
import { taskTypesWith } from '../lib/task-types';

/** Whether work is lying around. */
export function TaskAgingCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  const aging = useTaskAging({ warehouseCode });
  const { asOf, byType, oldestCreatedAt, timeZone } = aging.data ?? {};
  const oldest =
    asOf && oldestCreatedAt && timeZone
      ? ` The oldest is from ${formatDateTime(oldestCreatedAt, timeZone)}.`
      : '';

  return (
    <BarChartCard
      title="Open tasks by age"
      description={`Right now, by the time since they were created.${oldest}`}
      emptyMessage="No open tasks right now: everything is done."
      query={aging}
      rows={rowsOf}
      xKey="age"
      xLabel="Age"
      series={taskTypesWith((type) => (byType?.[type] ?? 0) > 0)}
      stacked
    />
  );
}

function rowsOf({ total, groups }: Schemas['TaskAgingDto']) {
  return total === 0
    ? []
    : groups.map(({ fromHours, toHours, byType }) => ({
        age: formatGroup(fromHours, toHours, 'h'),
        ...byType,
      }));
}
