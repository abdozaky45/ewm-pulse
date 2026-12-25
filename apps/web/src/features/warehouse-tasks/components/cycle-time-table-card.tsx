import type { Schemas } from '@ewm-pulse/contracts';

import { describeRange, type Filters } from '@/features/filters';
import { DURATION } from '@/shared/charts/chart-measure';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/lib/format';
import { DataCard } from '@/shared/ui/data-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { useCycleTime } from '../api/use-cycle-time';

/** How long tasks take, for the whole range. That is not the average of its days. */
export function CycleTimeTableCard(filters: Filters) {
  const period = describeRange(filters.range);

  return (
    <DataCard
      title={t('cycleTime.byType')}
      description={t('cycleTime.byTypeDescription', { period })}
      emptyMessage={t('tasks.noneConfirmed', { period })}
      query={useCycleTime(filters)}
      isEmpty={({ byType }) => byType.length === 0}
    >
      {({ byType }) => (
        <Table aria-label={t('cycleTime.byType')}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('cycleTime.type')}</TableHead>
              <TableHead className="text-right">{t('cycleTime.tasks')}</TableHead>
              <TableHead className="text-right">{t('cycleTime.median')}</TableHead>
              <TableHead className="text-right">{t('cycleTime.p90')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {byType.map((row) => (
              <TypeRow key={row.type} row={row} />
            ))}
          </TableBody>
        </Table>
      )}
    </DataCard>
  );
}

function TypeRow({ row }: { row: Schemas['CycleTimeOfTypeDto'] }) {
  const { type, count, medianSeconds, p90Seconds } = row;

  return (
    <TableRow>
      <TableCell className="font-medium">{t(`taskType.${type}`)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(count)}</TableCell>
      <TableCell className="text-right tabular-nums">{DURATION.format(medianSeconds)}</TableCell>
      <TableCell className="text-right tabular-nums">{DURATION.format(p90Seconds)}</TableCell>
    </TableRow>
  );
}
