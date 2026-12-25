import { cn } from 'cn';
import { type ReactNode, useId } from 'react';

import { t } from '@/shared/i18n';

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './card';
import { EmptyState } from './empty-state';
import { type FreshData, Freshness } from './freshness';
import { isSynced } from './is-synced';
import { QueryError } from './query-error';
import { Skeleton } from './skeleton';

/** The part of a query that a card needs. The result of `useQuery` fits. */
export interface CardQuery<T> {
  readonly data: T | undefined;
  readonly error: unknown;
  readonly refetch: () => unknown;
  /** Whether the data is still that of the filters before. */
  readonly isPlaceholderData: boolean;
}

export interface DataCardProps<T extends FreshData> {
  title: string;
  description?: ReactNode;
  query: CardQuery<T>;
  /** Whether the answer has nothing to show. */
  isEmpty?: (data: T) => boolean;
  /** Says in plain words why there is nothing, which is often good news. */
  emptyMessage?: string;
  /** Controls in the corner of the card. */
  action?: ReactNode;
  className?: string;
}

interface Props<T extends FreshData> extends DataCardProps<T> {
  /** Called only when there is something to show. */
  children: (data: T) => ReactNode;
}

/** The frame of every card with data from the API: its loading, empty and error states, and how recent it is. */
export function DataCard<T extends FreshData>({
  title,
  description,
  action,
  className,
  ...content
}: Props<T>) {
  const { data, error } = content.query;
  const titleId = useId();

  return (
    <Card role="group" aria-labelledby={titleId} className={cn('min-w-0', className)}>
      <CardHeader>
        <CardTitle>
          <h2 id={titleId}>{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {/* As high as the title, although a button is higher. */}
        {action && <CardAction className="-my-2 flex items-center gap-2">{action}</CardAction>}
      </CardHeader>
      <CardContent className="grow">{renderContent({ ...content, title })}</CardContent>
      {data && !error && (
        <CardFooter>
          <Freshness {...data} />
        </CardFooter>
      )}
    </Card>
  );
}

function renderContent<T extends FreshData>({
  title,
  query: { data, error, refetch, isPlaceholderData },
  isEmpty,
  emptyMessage = t('card.empty'),
  children,
}: Props<T>): ReactNode {
  // Before the data, because after a failed request the data is what was true earlier.
  if (error) {
    return (
      <QueryError
        title={t('card.failed', { title })}
        error={error}
        onRetry={() => {
          refetch();
        }}
      />
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label={t('card.loading', { title })}>
        <Skeleton className="h-64" />
      </div>
    );
  }
  // Before "empty": that nothing has arrived doesn't mean that there is nothing. A part of it would mislead, too.
  if (!isSynced(data)) {
    return <EmptyState message={t('card.notAllSynced')} />;
  }
  return (
    <div aria-busy={isPlaceholderData} className={cn(isPlaceholderData && 'opacity-60')}>
      {isEmpty?.(data) ? <EmptyState message={emptyMessage} /> : children(data)}
    </div>
  );
}
