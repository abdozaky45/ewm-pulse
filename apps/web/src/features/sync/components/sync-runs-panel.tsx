import type { Schemas } from '@ewm-pulse/contracts';
import { CircleCheckIcon, CircleXIcon, LoaderCircleIcon } from 'lucide-react';
import { cn } from 'cn';
import { useId, useState } from 'react';

import { explainCode } from '@/shared/api/describe-error';
import { t } from '@/shared/i18n';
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

type SyncRun = Schemas['SyncRunDto'];

const ENTITIES: readonly Schemas['SyncEntity'][] = [
  'warehouses',
  'storageTypes',
  'storageBins',
  'warehouseOrders',
  'warehouseTasks',
  'physicalStock',
  'deliveryOrders',
];
const RUN_STATUSES: readonly Schemas['SyncRunStatus'][] = ['running', 'succeeded', 'failed'];

export function SyncRunsPanel({ timeZone }: { timeZone: string }) {
  const [query, setQuery] = useState<SyncRunsQuery>({ page: 1 });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('syncRuns.title')}</h2>
        </CardTitle>
        <CardDescription>{t('syncRuns.description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <Filter
            label={t('syncRuns.data')}
            options={ENTITIES.map((value) => ({ value, label: t(`entity.${value}`) }))}
            value={query.entity}
            onChange={(entity) => {
              setQuery({ ...query, entity, page: 1 });
            }}
          />
          <Filter
            label={t('syncRuns.result')}
            options={RUN_STATUSES.map((value) => ({ value, label: t(`syncRunStatus.${value}`) }))}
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
  options: readonly { readonly value: T; readonly label: string }[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
}

function Filter<T extends string>({ label, options, value, onChange }: FilterProps<T>) {
  const id = useId();

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        size="sm"
        value={value ?? ''}
        onChange={(event) => {
          onChange(options.find((option) => option.value === event.target.value)?.value);
        }}
      >
        <NativeSelectOption value="">{t('syncRuns.all')}</NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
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
        title={t('syncRuns.failed')}
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) {
    return <Skeleton role="status" aria-label={t('syncRuns.loading')} className="h-80" />;
  }
  if (data.items.length === 0) {
    return <EmptyState message={t('syncRuns.empty')} />;
  }
  return (
    <div className={cn('space-y-4', isPlaceholderData && 'opacity-60')}>
      {/* Ten columns, which need to stand closer than usual to fit. */}
      <Table
        aria-label={t('syncRuns.table')}
        className="**:data-[slot=table-cell]:px-2 **:data-[slot=table-head]:px-2"
      >
        <TableHeader>
          <TableRow>
            <TableHead>{withZone(t('syncRuns.started'), timeZone)}</TableHead>
            <TableHead>{t('syncRuns.data')}</TableHead>
            <TableHead>{t('syncRuns.warehouse')}</TableHead>
            <TableHead>{t('syncRuns.mode')}</TableHead>
            <TableHead>{t('syncRuns.result')}</TableHead>
            <TableHead className="text-right">{t('syncRuns.fetched')}</TableHead>
            <TableHead className="text-right">{t('syncRuns.stored')}</TableHead>
            <TableHead className="text-right">{t('syncRuns.skipped')}</TableHead>
            <TableHead className="text-right">{t('syncRuns.deleted')}</TableHead>
            <TableHead className="text-right">{t('syncRuns.duration')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.items.map((run) => (
            <RunRow key={run.id} run={run} timeZone={timeZone} />
          ))}
        </TableBody>
      </Table>
      <Pager
        pagination={data.pagination}
        label={t('pager.label', { list: t('syncRuns.list') })}
        total={t('syncRuns.count', { count: data.pagination.totalItems })}
        onPageChange={onPageChange}
      />
    </div>
  );
}

function RunRow({ run, timeZone }: { run: SyncRun; timeZone: string }) {
  const { entity, warehouseCode, mode, status, error, errorCode, startedAt, durationMs, counts } =
    run;
  const { fetched, stored, skipped, deleted } = counts;

  return (
    <TableRow>
      <TableCell className="tabular-nums">{formatDateTimeCell(startedAt, timeZone)}</TableCell>
      <TableCell>{t(`entity.${entity}`)}</TableCell>
      <TableCell>{warehouseCode ?? '–'}</TableCell>
      <TableCell>{t(`syncMode.${mode}`)}</TableCell>
      <TableCell className="whitespace-normal">
        <p className="flex items-center gap-1.5">
          <RunStatusIcon status={status} />
          {t(`syncRunStatus.${status}`)}
        </p>
        {error !== null && (
          <p className="text-muted-foreground mt-1 min-w-52 text-xs">
            {explainCode(errorCode, error)}
          </p>
        )}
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
