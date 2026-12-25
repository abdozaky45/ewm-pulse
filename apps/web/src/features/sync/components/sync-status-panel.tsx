import type { Schemas } from '@ewm-pulse/contracts';
import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleXIcon,
  ClockAlertIcon,
  LoaderCircleIcon,
  type LucideIcon,
} from 'lucide-react';
import { cn } from 'cn';

import {
  formatAgo,
  formatDateTimeCell,
  formatDateTimeWithSeconds,
  formatDuration,
  formatNumber,
  withZone,
} from '@/shared/lib/format';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { useSyncStatus } from '../api/use-sync-status';
import { ENTITY_LABELS } from './labels';
import { TriggerSyncButton } from './trigger-sync-button';

type EntityStatus = Schemas['EntitySyncStatusDto'];

const HEALTH: Readonly<
  Record<Schemas['SyncHealth'], { label: string; icon: LucideIcon; className: string }>
> = {
  upToDate: { label: 'Up to date', icon: CircleCheckIcon, className: 'text-good' },
  late: { label: 'Late', icon: ClockAlertIcon, className: 'text-warning' },
  failed: { label: 'Failed', icon: CircleXIcon, className: 'text-critical' },
  neverSynced: {
    label: 'Not synced yet',
    icon: CircleDashedIcon,
    className: 'text-muted-foreground',
  },
};

export function SyncStatusPanel() {
  const { data } = useSyncStatus();

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Data from SAP</h2>
        </CardTitle>
        <CardDescription>
          {data?.isEnabled === false
            ? 'The background sync is switched off, so this data gets older and older.'
            : 'Copied in the background. The dashboard shows this copy and never waits for SAP.'}
        </CardDescription>
        {data?.isManualTriggerEnabled && (
          <CardAction>
            <TriggerSyncButton />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <PanelContent />
      </CardContent>
    </Card>
  );
}

function PanelContent() {
  const { data, isError, error, refetch } = useSyncStatus();

  // Before the data, because after a failed poll the data is what was true earlier.
  if (isError) {
    return (
      <QueryError
        title="Could not load the sync status"
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) {
    return <Skeleton role="status" aria-label="Loading the sync status" className="h-80" />;
  }

  return (
    <Table aria-label="Sync status">
      <TableHeader>
        <TableRow>
          <TableHead>Data</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Last success</TableHead>
          <TableHead>{withZone('Last attempt', data.timeZone)}</TableHead>
          <TableHead className="text-right">Interval</TableHead>
          <TableHead className="text-right">Records</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.entities.map((status) => (
          <EntityRow key={status.entity} status={status} timeZone={data.timeZone} />
        ))}
      </TableBody>
    </Table>
  );
}

function EntityRow({ status, timeZone }: { status: EntityStatus; timeZone: string }) {
  const { entity, lagSeconds, lastSuccessAt, lastAttemptAt, intervalSeconds, recordCount } = status;

  return (
    <TableRow>
      <TableCell className="font-medium">{ENTITY_LABELS[entity]}</TableCell>
      <TableCell className="whitespace-normal">
        <Health status={status} />
      </TableCell>
      <TableCell
        title={lastSuccessAt ? formatDateTimeWithSeconds(lastSuccessAt, timeZone) : undefined}
      >
        {lagSeconds === null ? '–' : formatAgo(lagSeconds * 1_000)}
      </TableCell>
      <TableCell className="tabular-nums">
        {lastAttemptAt ? formatDateTimeCell(lastAttemptAt, timeZone) : '–'}
      </TableCell>
      <TableCell className="text-right">{formatDuration(intervalSeconds * 1_000)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(recordCount)}</TableCell>
    </TableRow>
  );
}

function Health({ status: { health, isRunning, failures } }: { status: EntityStatus }) {
  const { label, icon: Icon, className } = HEALTH[health];

  return (
    <div className="min-w-44 space-y-1">
      <p className="flex items-center gap-1.5">
        <Icon aria-hidden className={cn('size-4 shrink-0', className)} />
        {label}
        {isRunning && (
          <span className="text-muted-foreground ml-2 flex items-center gap-1.5">
            <LoaderCircleIcon aria-hidden className="size-3.5 animate-spin motion-reduce:hidden" />
            Running
          </span>
        )}
      </p>
      {failures.map(({ warehouseCode, error }) => (
        <p key={warehouseCode} className="text-muted-foreground max-w-prose text-xs">
          {warehouseCode ? `${warehouseCode}: ${error}` : error}
        </p>
      ))}
    </div>
  );
}
