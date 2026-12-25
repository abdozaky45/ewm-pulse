import type { Schemas } from '@ewm-pulse/contracts';
import { CircleCheckIcon, CircleXIcon, LoaderCircleIcon } from 'lucide-react';
import { cn } from 'cn';
import { useId, useState } from 'react';

import { formatDateTimeCell, formatDuration, formatNumber, withZone } from '@/shared/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { Label } from '@/shared/ui/label';
import { NativeSelect, NativeSelectOption } from '@/shared/ui/native-select';
import { Pager } from '@/shared/ui/pager';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { type SyncRunsQuery, useSyncRuns } from '../api/use-sync-runs';
import { ENTITY_LABELS, MODE_LABELS, RUN_STATUS_LABELS } from './labels';

type SyncRun = Schemas['SyncRunDto'];

export function SyncRunsPanel({ timeZone }: { timeZone: string }) {
  const [query, setQuery] = useState<SyncRunsQuery>({ page: 1 });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Runs</h2>
        </CardTitle>
        <CardDescription>What the sync has done in the last 30 days.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <Filter
            label="Data"
            options={ENTITY_LABELS}
            value={query.entity}
            onChange={(entity) => {
              setQuery({ ...query, entity, page: 1 });
            }}
          />
          <Filter
            label="Result"
            options={RUN_STATUS_LABELS}
            value={query.status}
            onChange={(status) => {
              setQuery({ ...query, status, page: 1 });
            }}
          />
        </div>
        <Runs
          query={query}
          timeZone={timeZone}
          onPageChange={(page) => {
            setQuery({ ...query, page });
          }}
        />
      </CardContent>
    </Card>
  );
}

interface FilterProps<T extends string> {
  label: string;
  options: Readonly<Record<T, string>>;
  value: T | undefined;
  onChange: (value: T | undefined) => void;
}

function Filter<T extends string>({ label, options, value, onChange }: FilterProps<T>) {
  const id = useId();
  const names = Object.keys(options) as T[];

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        size="sm"
        value={value ?? ''}
        onChange={(event) => {
          onChange(names.find((name) => name === event.target.value));
        }}
      >
        <NativeSelectOption value="">All</NativeSelectOption>
        {names.map((name) => (
          <NativeSelectOption key={name} value={name}>
            {options[name]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}

interface RunsProps {
  query: SyncRunsQuery;
  timeZone: string;
  onPageChange: (page: number) => void;
}

function Runs({ query, timeZone, onPageChange }: RunsProps) {
  const { data, error, refetch, isPlaceholderData } = useSyncRuns(query);

  if (error) {
    return (
      <QueryError
        title="Could not load the runs"
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) {
    return <Skeleton role="status" aria-label="Loading the runs" className="h-80" />;
  }
  if (data.items.length === 0) {
    return <EmptyState message="There are no such runs." />;
  }
  return (
    <div className={cn('space-y-4', isPlaceholderData && 'opacity-60')}>
      {/* Ten columns, which need to stand closer than usual to fit. */}
      <Table
        aria-label="Sync runs"
        className="**:data-[slot=table-cell]:px-2 **:data-[slot=table-head]:px-2"
      >
        <TableHeader>
          <TableRow>
            <TableHead>{withZone('Started', timeZone)}</TableHead>
            <TableHead>Data</TableHead>
            <TableHead>Warehouse</TableHead>
            <TableHead>Mode</TableHead>
            <TableHead>Result</TableHead>
            <TableHead className="text-right">Received</TableHead>
            <TableHead className="text-right">Written</TableHead>
            <TableHead className="text-right">Unchanged</TableHead>
            <TableHead className="text-right">Deleted</TableHead>
            <TableHead className="text-right">Duration</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((run) => (
            <RunRow key={run.id} run={run} timeZone={timeZone} />
          ))}
        </TableBody>
      </Table>
      <Pager pagination={data.pagination} itemsLabel="runs" onPageChange={onPageChange} />
    </div>
  );
}

function RunRow({ run, timeZone }: { run: SyncRun; timeZone: string }) {
  const { entity, warehouseCode, mode, status, error, startedAt, durationMs, counts } = run;
  const { fetched, stored, skipped, deleted } = counts;

  return (
    <TableRow>
      <TableCell className="tabular-nums">{formatDateTimeCell(startedAt, timeZone)}</TableCell>
      <TableCell>{ENTITY_LABELS[entity]}</TableCell>
      <TableCell>{warehouseCode ?? '–'}</TableCell>
      <TableCell>{MODE_LABELS[mode]}</TableCell>
      <TableCell className="whitespace-normal">
        <p className="flex items-center gap-1.5">
          <RunStatusIcon status={status} />
          {RUN_STATUS_LABELS[status]}
        </p>
        {error !== null && <p className="text-muted-foreground mt-1 min-w-52 text-xs">{error}</p>}
      </TableCell>
      {Object.entries({ fetched, stored, skipped, deleted }).map(([name, count]) => (
        <TableCell key={name} className="text-right tabular-nums">
          {status === 'running' ? '–' : formatNumber(count)}
        </TableCell>
      ))}
      <TableCell className="text-right tabular-nums">
        {durationMs === null ? '–' : formatDuration(durationMs)}
      </TableCell>
    </TableRow>
  );
}

function RunStatusIcon({ status }: Pick<SyncRun, 'status'>) {
  switch (status) {
    case 'succeeded':
      return <CircleCheckIcon aria-hidden className="text-good size-4 shrink-0" />;
    case 'failed':
      return <CircleXIcon aria-hidden className="text-critical size-4 shrink-0" />;
    case 'running':
      return (
        <LoaderCircleIcon
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 animate-spin motion-reduce:animate-none"
        />
      );
  }
}
