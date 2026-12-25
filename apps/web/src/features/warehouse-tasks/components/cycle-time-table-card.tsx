import type { Schemas } from '@ewm-pulse/contracts';

import { describeRange, type Filters } from '@/features/filters';
import { DURATION } from '@/shared/charts/chart-measure';
import { formatNumber } from '@/shared/lib/format';
import { DataCard } from '@/shared/ui/data-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { useCycleTime } from '../api/use-cycle-time';
import { labelOfTaskType } from '../lib/task-types';

/** How long tasks take, for the whole range. That is not the average of its days. */
export function CycleTimeTableCard(filters: Filters) {
  return (
    <DataCard
      title="Cycle time by type"
      description={`From creation to confirmation, for tasks confirmed ${describeRange(filters.range)}.`}
      emptyMessage={`No task was confirmed ${describeRange(filters.range)}.`}
      query={useCycleTime(filters)}
      isEmpty={({ byType }) => byType.length === 0}
    >
      {({ byType }) => (
        <Table aria-label="Cycle time by type">
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Tasks</TableHead>
              <TableHead className="text-right">Median</TableHead>
              <TableHead className="text-right">90th percentile</TableHead>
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
      <TableCell className="font-medium">{labelOfTaskType(type)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(count)}</TableCell>
      <TableCell className="text-right tabular-nums">{DURATION.format(medianSeconds)}</TableCell>
      <TableCell className="text-right tabular-nums">{DURATION.format(p90Seconds)}</TableCell>
    </TableRow>
  );
}
