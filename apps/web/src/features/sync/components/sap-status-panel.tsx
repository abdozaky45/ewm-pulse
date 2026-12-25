import type { Schemas } from '@ewm-pulse/contracts';
import { CircleCheckIcon, CircleXIcon } from 'lucide-react';

import { explainCode } from '@/shared/api/describe-error';
import { t } from '@/shared/i18n';
import { formatDuration, formatTimeWithSeconds } from '@/shared/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';

import { useSapStatus } from '../api/use-sap-status';

type SapStatus = Schemas['SapStatusDto'];

/** An adapter without a name here is shown as it is. */
const ADAPTERS: ReadonlyMap<string, 'sap.mock' | 'sap.sandbox'> = new Map([
  ['mock', 'sap.mock'],
  ['sandbox', 'sap.sandbox'],
]);

export function SapStatusPanel({ timeZone }: { timeZone: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('sap.title')}</h2>
        </CardTitle>
        <CardDescription>{t('sap.description')}</CardDescription>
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
        title={t('sap.failed')}
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label={t('sap.checking')} className="space-y-3">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-24" />
      </div>
    );
  }
  return <StatusReport status={data} timeZone={timeZone} />;
}

function StatusReport({ status, timeZone }: { status: SapStatus; timeZone: string }) {
  const { adapter, host, reachable, latencyMs, problem, problemCode, checkedAt } = status;
  const adapterName = ADAPTERS.get(adapter);
  const facts = [
    [t('sap.system'), adapterName ? t(adapterName) : adapter],
    [t('sap.host'), host],
    [t('sap.responseTime'), latencyMs === null ? '–' : formatDuration(latencyMs)],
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
          {t(reachable ? 'sap.reachable' : 'sap.notReachable')}
        </p>
        {problem !== null && (
          <p className="text-muted-foreground">{explainCode(problemCode, problem)}</p>
        )}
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
        {t('system.checkedAt', { time: formatTimeWithSeconds(checkedAt, timeZone) })}
      </p>
    </div>
  );
}
