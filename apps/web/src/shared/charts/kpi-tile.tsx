import { cn } from 'cn';
import { ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Card, CardContent } from '@/shared/ui/card';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';

import { formatChange, formatCompact } from '../lib/format';

interface KpiTrend {
  /** The change as a ratio: `0.042` is 4.2% more. */
  change: number;
  /** What it is compared with, such as "vs yesterday". */
  period: string;
  /** Which direction is good news. More overdue tasks, for example, is not. */
  goodWhen: 'up' | 'down';
}

interface KpiTileProps {
  label: string;
  /** The number, or `undefined` until it has loaded. */
  value: number | undefined;
  format?: (value: number) => string;
  trend?: KpiTrend;
  error?: unknown;
  onRetry: () => void;
}

/** One number that matters, and how it is developing. */
export function KpiTile({
  label,
  value,
  format = formatCompact,
  trend,
  error,
  onRetry,
}: KpiTileProps) {
  let content: ReactNode;
  if (error) {
    content = <QueryError title="Could not load this number" error={error} onRetry={onRetry} />;
  } else if (value === undefined) {
    content = (
      <div role="status" aria-label={`Loading ${label}`} className="space-y-2">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-4 w-32" />
      </div>
    );
  } else {
    content = (
      <>
        <p className="text-3xl font-semibold tracking-tight">{format(value)}</p>
        {trend && <Trend {...trend} />}
      </>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-1">
        <h2 className="text-muted-foreground text-sm">{label}</h2>
        {content}
      </CardContent>
    </Card>
  );
}

function Trend({ change, period, goodWhen }: KpiTrend) {
  const direction = change === 0 ? 'flat' : change > 0 ? 'up' : 'down';
  const Icon = { up: ArrowUpRightIcon, down: ArrowDownRightIcon, flat: ArrowRightIcon }[direction];
  const isGood = direction === goodWhen;

  return (
    <p className="text-muted-foreground flex items-center gap-1 text-sm">
      <span
        className={cn(
          'flex items-center gap-1 font-medium',
          direction !== 'flat' && (isGood ? 'text-good-text' : 'text-critical-text'),
        )}
      >
        <Icon aria-hidden className="size-4" />
        {formatChange(change)}
      </span>
      {period}
    </p>
  );
}
