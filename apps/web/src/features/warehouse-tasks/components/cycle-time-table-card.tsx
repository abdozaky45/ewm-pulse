import type { Schemas } from '@ewm-pulse/contracts';
import { cn } from 'cn';

import { describeRange, type Filters } from '@/features/filters';
import { DURATION } from '@/shared/charts/chart-measure';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/lib/format';
import { DataCard } from '@/shared/ui/data-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { useCycleTime } from '../api/use-cycle-time';

/** Otherwise its last column, the 90th percentile, would only be there after scrolling. */
const FITS_ON_A_PHONE = cn(
  'max-sm:**:data-[slot=table-cell]:px-2 max-sm:**:data-[slot=table-head]:px-2',
  'max-sm:**:data-[slot=table-head]:whitespace-normal',
);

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
        <Table aria-label={t('cycleTime.byType')} className={FITS_ON_A_PHONE}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('cycleTime.type')}</TableHead>
              <TableHead isNumber>{t('cycleTime.tasks')}</TableHead>
              <TableHead isNumber>{t('cycleTime.median')}</TableHead>
              <TableHead isNumber>{t('cycleTime.p90')}</TableHead>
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
      <TableCell className="font-medium max-sm:whitespace-normal">
        {t(`taskType.${type}`)}
      </TableCell>
      <TableCell isNumber>{formatNumber(count)}</TableCell>
      <TableCell isNumber>{DURATION.format(medianSeconds)}</TableCell>
      <TableCell isNumber>{DURATION.format(p90Seconds)}</TableCell>
    </TableRow>
  );
}
