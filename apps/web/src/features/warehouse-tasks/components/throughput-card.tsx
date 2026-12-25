import type { Schemas } from '@ewm-pulse/contracts';
import type { ReactNode } from 'react';

import { describeRange, lengthOf } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import type { FormatX } from '@/shared/charts/chart-frame';
import { t } from '@/shared/i18n';
import { formatDateTimeTick, formatDay, formatTimeTick, formatWeekday } from '@/shared/lib/format';

import { type ThroughputQuery, useThroughput } from '../api/use-throughput';
import { taskTypesWith } from '../lib/task-types';

const TEXTS = {
  day: { description: 'throughput.perDay', x: 'chart.day', soFar: 'throughput.todaySoFar' },
  hour: { description: 'throughput.perHour', x: 'chart.hour', soFar: 'throughput.hourSoFar' },
} as const;

interface ThroughputCardProps extends ThroughputQuery {
  /** Another sentence for the description. */
  hint?: string | undefined;
  action?: ReactNode;
}

/** How much work gets done, and when. */
export function ThroughputCard({ hint, action, ...query }: ThroughputCardProps) {
  const throughput = useThroughput(query);
  const { bucket, range } = query;
  const { byType, buckets } = throughput.data ?? {};
  const goingOn = buckets?.find(({ isFinal }) => !isFinal);
  const isOneDay = lengthOf(range) === 1;
  const period = describeRange(range);

  return (
    <BarChartCard
      title={t('throughput.title')}
      description={[t(TEXTS[bucket].description, { period }), hint].filter(Boolean).join(' ')}
      emptyMessage={t('tasks.noneConfirmed', { period })}
      query={throughput}
      rows={rowsOf}
      xKey="startsAt"
      xLabel={t(TEXTS[bucket].x)}
      hasTimeAxis
      {...(bucket === 'day'
        ? DAILY
        : { ...HOURLY, formatX: isOneDay ? formatTimeTick : HOURLY.formatX })}
      series={taskTypesWith((type) => (byType?.[type] ?? 0) > 0)}
      stacked
      unfinished={goingOn && { x: goingOn.startsAt, label: t(TEXTS[bucket].soFar) }}
      action={action}
    />
  );
}

const DAILY: { formatX: FormatX; formatXLong: FormatX } = {
  formatX: formatDay,
  formatXLong: formatWeekday,
};
const HOURLY: { formatX: FormatX; formatXLong: FormatX } = {
  formatX: formatDateTimeTick,
  formatXLong: formatDateTimeTick,
};

function rowsOf({ total, buckets }: Schemas['ThroughputDto']) {
  return total === 0 ? [] : buckets.map(({ startsAt, byType }) => ({ startsAt, ...byType }));
}
