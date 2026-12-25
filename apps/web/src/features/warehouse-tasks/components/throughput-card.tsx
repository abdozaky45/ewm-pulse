import type { Schemas } from '@ewm-pulse/contracts';
import type { ReactNode } from 'react';

import { describeRange, lengthOf } from '@/features/filters';
import { BarChartCard } from '@/shared/charts/bar-chart-card';
import type { FormatX } from '@/shared/charts/chart-frame';
import { formatDateTimeTick, formatDay, formatTimeTick, formatWeekday } from '@/shared/lib/format';

import { type ThroughputQuery, useThroughput } from '../api/use-throughput';
import { taskTypesWith } from '../lib/task-types';

interface ThroughputCardProps extends ThroughputQuery {
  /** Another sentence for the description. */
  hint?: string | undefined;
  action?: ReactNode;
}

/** How much work gets done, and when. */
export function ThroughputCard({ hint, action, ...query }: ThroughputCardProps) {
  const throughput = useThroughput(query);
  const { bucket, range } = query;
  const { byType } = throughput.data ?? {};
  const isOneDay = lengthOf(range) === 1;

  return (
    <BarChartCard
      title="Throughput"
      description={`Confirmed tasks per ${bucket} ${describeRange(range)}, by type.${hint ? ` ${hint}` : ''}`}
      emptyMessage={`No task was confirmed ${describeRange(range)}.`}
      query={throughput}
      rows={rowsOf}
      xKey="startsAt"
      xLabel={bucket === 'day' ? 'Day' : 'Hour'}
      hasTimeAxis
      {...(bucket === 'day'
        ? DAILY
        : { ...HOURLY, formatX: isOneDay ? formatTimeTick : HOURLY.formatX })}
      series={taskTypesWith((type) => (byType?.[type] ?? 0) > 0)}
      stacked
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
