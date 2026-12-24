import type { ReactNode } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { QueryError } from '@/shared/ui/query-error';
import { Skeleton } from '@/shared/ui/skeleton';

/** What every chart card takes. `data`, `error` and `onRetry` fit the result of a query. */
export interface ChartCardProps<Row> {
  title: string;
  description?: string;
  /** The rows, or `undefined` until they have loaded. */
  data: readonly Row[] | undefined;
  error?: unknown;
  onRetry: () => void;
  emptyMessage?: string;
}

interface Props<Row> extends ChartCardProps<Row> {
  /** Draws the chart. Called only when there are rows to draw. */
  children: (rows: readonly Row[]) => ReactNode;
}

/** The frame of a chart, with its loading, empty and error states. */
export function ChartCard<Row>({ title, description, children, ...content }: Props<Row>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{renderContent({ ...content, title, children })}</CardContent>
    </Card>
  );
}

function renderContent<Row>({
  title,
  data,
  error,
  onRetry,
  emptyMessage = 'No data for this period.',
  children,
}: Props<Row>): ReactNode {
  if (error) {
    return <QueryError title={`Could not load “${title}”`} error={error} onRetry={onRetry} />;
  }
  if (!data) {
    return (
      <div role="status" aria-label={`Loading ${title}`}>
        <Skeleton className="h-64" />
      </div>
    );
  }
  return data.length === 0 ? <EmptyState message={emptyMessage} /> : children(data);
}
