import { CircleCheckIcon, CircleXIcon, TriangleAlertIcon } from 'lucide-react';

import { t } from '@/shared/i18n';
import { formatTimeWithSeconds } from '@/shared/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';

import { useReadiness } from '../api/use-readiness';
import type { Dependency, Readiness } from '../types/readiness';

const DEPENDENCIES: Readonly<Record<Dependency, string>> = {
  database: 'PostgreSQL',
  redis: 'Redis',
};

/** The time zone is a parameter, because what this panel checks can be all that works. */
export function SystemStatusPanel({ timeZone }: { timeZone: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('system.title')}</h2>
        </CardTitle>
        <CardDescription>{t('system.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <PanelContent timeZone={timeZone} />
      </CardContent>
    </Card>
  );
}

function PanelContent({ timeZone }: { timeZone: string }) {
  const { data, isError, error, refetch, dataUpdatedAt } = useReadiness();

  // Before the data, because after a failed poll the data is what was true earlier.
  if (isError) {
    return (
      <QueryError
        title={t('system.failed')}
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label={t('system.checking')} className="space-y-3">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-16" />
      </div>
    );
  }
  return (
    <ReadinessReport
      readiness={data}
      checkedAt={formatTimeWithSeconds(new Date(dataUpdatedAt), timeZone)}
    />
  );
}

function ReadinessReport({ readiness, checkedAt }: { readiness: Readiness; checkedAt: string }) {
  const dependencies = Object.entries(DEPENDENCIES) as [Dependency, string][];

  return (
    <div className="space-y-4 text-sm">
      <p role="status" className="flex items-center gap-2 text-base font-medium">
        {readiness.state === 'healthy' ? (
          <>
            <CircleCheckIcon aria-hidden className="text-good size-5" />
            {t('system.healthy')}
          </>
        ) : (
          <>
            <TriangleAlertIcon aria-hidden className="text-warning size-5" />
            {t('system.degraded')}
          </>
        )}
      </p>
      <ul className="divide-y rounded-md border">
        {dependencies.map(([name, label]) => (
          <li key={name} className="flex items-center justify-between px-4 py-2.5">
            {label}
            <DependencyState isUp={!readiness.down.includes(name)} />
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-xs">{t('system.checkedAt', { time: checkedAt })}</p>
    </div>
  );
}

function DependencyState({ isUp }: { isUp: boolean }) {
  return (
    <span className="text-muted-foreground flex items-center gap-1.5">
      {isUp ? (
        <CircleCheckIcon aria-hidden className="text-good size-4" />
      ) : (
        <CircleXIcon aria-hidden className="text-critical size-4" />
      )}
      {t(isUp ? 'system.up' : 'system.down')}
    </span>
  );
}
