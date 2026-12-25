import { cn } from 'cn';
import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { Link, type To } from 'react-router';

import { t } from '@/shared/i18n';
import { Card, CardContent } from '@/shared/ui/card';
import type { CardQuery } from '@/shared/ui/data-card';
import { type FreshData, Freshness } from '@/shared/ui/freshness';
import { isSynced } from '@/shared/ui/is-synced';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';

import { formatChange, formatCompact } from '../lib/format';

export interface KpiTrend {
  /** The change in percent, or `null` when there is nothing to compare with. */
  change: number | null;
  /** What it is compared with, such as "vs yesterday". */
  period: string;
  /** Which direction is good news. More overdue tasks, for example, is not. */
  goodWhen: 'up' | 'down';
}

export interface KpiNote {
  text: string;
  /** Whether somebody should do something about it. */
  isWarning?: boolean;
}

interface KpiTileProps<T extends FreshData> {
  label: string;
  /** Several tiles can share one. */
  query: CardQuery<T>;
  /** Finds the number in the answer. `null` when there is none, for example no percentage of nothing. */
  value: (data: T) => number | null;
  format?: (value: number) => string;
  trend?: (data: T) => KpiTrend;
  /** One more line about the number. */
  note?: (data: T) => KpiNote;
  /** The page that says more. */
  to?: To;
}

/** One number that matters, how it is developing, and how recent it is. */
export function KpiTile<T extends FreshData>({ label, to, ...content }: KpiTileProps<T>) {
  const labelId = useId();

  return (
    <Card
      role="group"
      aria-labelledby={labelId}
      className={cn(
        'has-focus-visible:ring-ring relative min-w-0 has-focus-visible:ring-2',
        to && 'hover:bg-accent/40 transition-colors',
      )}
    >
      <CardContent className="flex grow flex-col gap-1">
        <h2 id={labelId} className="text-muted-foreground text-sm">
          {to ? (
            // The link covers the tile, but a screen reader reads only its text.
            <Link to={to} className="outline-none after:absolute after:inset-0">
              {label}
            </Link>
          ) : (
            label
          )}
        </h2>
        <Content label={label} {...content} />
      </CardContent>
    </Card>
  );
}

function Content<T extends FreshData>({
  label,
  query: { data, error, refetch, isPlaceholderData },
  value: valueOf,
  format = formatCompact,
  trend,
  note,
}: Omit<KpiTileProps<T>, 'to'>): ReactNode {
  // Before the data, because after a failed request the data is what was true earlier.
  if (error) {
    return (
      // Above the link, which would take the click.
      <div className="relative z-1 pt-1">
        <QueryError
          title={t('tile.failed')}
          error={error}
          isCompact
          onRetry={() => {
            refetch();
          }}
        />
      </div>
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label={t('card.loading', { title: label })} className="space-y-2">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-4 w-32" />
      </div>
    );
  }

  // Before the first sync, every number is zero, and "0 overdue" would be good news.
  const isKnown = isSynced(data);
  const value = isKnown ? valueOf(data) : null;
  return (
    <div
      aria-busy={isPlaceholderData}
      className={cn('flex grow flex-col gap-1', isPlaceholderData && 'opacity-60')}
    >
      <p className="text-3xl font-semibold tracking-tight">
        {value === null ? '–' : format(value)}
      </p>
      {isKnown && trend && <Trend {...trend(data)} />}
      {isKnown && note && <Note {...note(data)} />}
      <div className="mt-auto pt-2">
        <Freshness {...data} />
      </div>
    </div>
  );
}

function Trend({ change, period, goodWhen }: KpiTrend) {
  if (change === null) {
    return <p className="text-muted-foreground text-sm">{t('tile.nothingToCompare')}</p>;
  }
  const direction = change === 0 ? 'flat' : change > 0 ? 'up' : 'down';
  const Icon = { up: ArrowUpRightIcon, down: ArrowDownRightIcon, flat: ArrowRightIcon }[direction];
  const isGood = direction === goodWhen;

  return (
    <p className="text-muted-foreground flex flex-wrap items-center gap-x-1 text-sm">
      <span
        className={cn(
          'flex items-center gap-1 font-medium',
          direction !== 'flat' && (isGood ? 'text-good-text' : 'text-critical-text'),
        )}
      >
        <Icon aria-hidden className="size-4 rtl:-scale-x-100" />
        {formatChange(change)}
      </span>
      {period}
    </p>
  );
}

function Note({ text, isWarning = false }: KpiNote) {
  return (
    <p
      className={cn(
        'flex items-center gap-1 text-sm',
        isWarning ? 'text-critical-text font-medium' : 'text-muted-foreground',
      )}
    >
      {isWarning && <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />}
      {text}
    </p>
  );
}
