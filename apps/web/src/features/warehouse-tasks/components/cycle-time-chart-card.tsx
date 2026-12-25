import type { Schemas } from '@ewm-pulse/contracts';

import { describeRange, type Filters } from '@/features/filters';
import { DURATION } from '@/shared/charts/chart-measure';
import { LineChartCard } from '@/shared/charts/line-chart-card';
import { t } from '@/shared/i18n';
import { formatDay, formatWeekday } from '@/shared/lib/format';

import { useCycleTime } from '../api/use-cycle-time';
import { taskTypesWith } from '../lib/task-types';

const FIGURES = {
  medianSeconds: { title: 'cycleTime.medianTitle', description: 'cycleTime.medianDescription' },
  p90Seconds: { title: 'cycleTime.p90Title', description: 'cycleTime.p90Description' },
} as const;

interface CycleTimeChartCardProps extends Filters {
  figure: keyof typeof FIGURES;
}

/** How long tasks take, for each day. Two charts instead of one with twice as many lines. */
export function CycleTimeChartCard({ figure, ...filters }: CycleTimeChartCardProps) {
  const cycleTime = useCycleTime(filters);
  const types = new Set(cycleTime.data?.byType.map(({ type }) => type));

  return (
    <LineChartCard
      title={t(FIGURES[figure].title)}
      description={t(FIGURES[figure].description)}
      emptyMessage={t('tasks.noneConfirmed', { period: describeRange(filters.range) })}
      query={cycleTime}
      rows={(data) => rowsOf(data, figure)}
      xKey="startsAt"
      xLabel={t('chart.day')}
      hasTimeAxis
      formatX={formatDay}
      formatXLong={formatWeekday}
      series={taskTypesWith((type) => types.has(type))}
      measure={DURATION}
    />
  );
}

function rowsOf({ byType, days }: Schemas['CycleTimeDto'], figure: keyof typeof FIGURES) {
  return byType.length === 0
    ? []
    : days.map((day) => {
        const secondsOf = (type: Schemas['WarehouseTaskType']) =>
          day.byType.find((item) => item.type === type)?.[figure] ?? null;
        return {
          startsAt: day.startsAt,
          putaway: secondsOf('putaway'),
          picking: secondsOf('picking'),
          internalMovement: secondsOf('internalMovement'),
          physicalInventory: secondsOf('physicalInventory'),
          postingChange: secondsOf('postingChange'),
          unknown: secondsOf('unknown'),
        };
      });
}
