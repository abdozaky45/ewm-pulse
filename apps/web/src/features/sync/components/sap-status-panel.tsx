import type { Schemas } from '@ewm-pulse/contracts';
import { CircleCheckIcon, CircleXIcon } from 'lucide-react';

import { formatNumber, formatTimeWithSeconds } from '@/shared/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';

import { useSapStatus } from '../api/use-sap-status';

type SapStatus = Schemas['SapStatusDto'];

/** An adapter without a name here is shown as it is. */
const ADAPTERS: Readonly<Record<string, string>> = {
  mock: 'Local mock',
  sandbox: 'SAP sandbox',
};

export function SapStatusPanel({ timeZone }: { timeZone: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>SAP connection</h2>
        </CardTitle>
        <CardDescription>Where the warehouse data comes from.</CardDescription>
      </CardHeader>
      <CardContent>
        <PanelContent timeZone={timeZone} />
      </CardContent>
    </Card>
  );
}

function PanelContent({ timeZone }: { timeZone: string }) {
  const { data, isError, error, refetch } = useSapStatus();

  // Before the data, because after a failed poll the data is what was true earlier.
  if (isError) {
    return (
      <QueryError
        title="Could not check the SAP connection"
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label="Checking the SAP connection" className="space-y-3">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-24" />
      </div>
    );
  }
  return <StatusReport status={data} timeZone={timeZone} />;
}

function StatusReport({ status, timeZone }: { status: SapStatus; timeZone: string }) {
  const { adapter, host, reachable, latencyMs, problem, checkedAt } = status;
  const facts = [
    ['System', ADAPTERS[adapter] ?? adapter],
    ['Host', host],
    ['Response time', latencyMs === null ? '–' : `${formatNumber(latencyMs)} ms`],
  ];

  return (
    <div className="space-y-4 text-sm">
      <div role="status" className="space-y-1">
        <p className="flex items-center gap-2 text-base font-medium">
          {reachable ? (
            <CircleCheckIcon aria-hidden className="text-good size-5" />
          ) : (
            <CircleXIcon aria-hidden className="text-critical size-5" />
          )}
          {reachable ? 'Reachable' : 'Not reachable'}
        </p>
        {problem !== null && <p className="text-muted-foreground">{problem}</p>}
      </div>
      <dl className="divide-y rounded-md border">
        {facts.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5">
            <dt>{label}</dt>
            <dd className="text-muted-foreground min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground text-xs">
        Checked at {formatTimeWithSeconds(checkedAt, timeZone)}
      </p>
    </div>
  );
}
