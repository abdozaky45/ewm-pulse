import type { Schemas } from '@ewm-pulse/contracts';

import type { Filters } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import { t } from '@/shared/i18n';
import { formatDateTime, formatGroup } from '@/shared/lib/format';

import { useTaskAging } from '../api/use-task-aging';
import { taskTypesWith } from '../lib/task-types';

/** Whether work is lying around. */
export function TaskAgingCard({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  const aging = useTaskAging({ warehouseCode });
  const { asOf, byType, oldestCreatedAt, timeZone } = aging.data ?? {};
  const oldest =
    asOf &&
    oldestCreatedAt &&
    timeZone &&
    t('aging.oldest', { time: formatDateTime(oldestCreatedAt, timeZone) });

  return (
    <BarChartCard
      title={t('aging.title')}
      description={[t('aging.description'), oldest].filter(Boolean).join(' ')}
      emptyMessage={t('aging.empty')}
      query={aging}
      rows={rowsOf}
      xKey="age"
      xLabel={t('aging.age')}
      series={taskTypesWith((type) => (byType?.[type] ?? 0) > 0)}
      stacked
    />
  );
}

function rowsOf({ total, groups }: Schemas['TaskAgingDto']) {
  return total === 0
    ? []
    : groups.map(({ fromHours, toHours, byType }) => ({
        age: formatGroup(fromHours, toHours, 'hours'),
        ...byType,
      }));
}
