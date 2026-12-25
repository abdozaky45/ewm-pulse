import { ChartColumnIcon, TableIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { t } from '@/shared/i18n';
import { Button } from '@/shared/ui/button';
import { DataCard, type DataCardProps } from '@/shared/ui/data-card';
import type { FreshData } from '@/shared/ui/freshness';
import { isSynced } from '@/shared/ui/is-synced';

import { type ChartColumn, ChartTable } from './chart-table';

/** What every chart card takes. `query` fits the result of `useQuery`. */
export interface ChartCardProps<T extends FreshData, Row> extends Omit<
  DataCardProps<T>,
  'isEmpty'
> {
  /** Finds what to draw in the answer. No rows mean that there is nothing to show. */
  rows: (data: T) => readonly Row[];
}

interface Props<T extends FreshData, Row> extends ChartCardProps<T, Row> {
  /** For the view as a table. */
  columns: (data: T) => readonly ChartColumn<Row>[];
  /** Draws the chart. Called only when there are rows to draw. */
  children: (rows: readonly Row[], data: T) => ReactNode;
}

/** The frame of a chart, which can also be read as a table. */
export function ChartCard<T extends FreshData, Row>({
  rows: rowsOf,
  columns,
  action,
  children,
  ...card
}: Props<T, Row>) {
  const [isTable, setIsTable] = useState(false);
  const { data, error } = card.query;
  const hasRows = data !== undefined && !error && isSynced(data) && rowsOf(data).length > 0;
  const Icon = isTable ? ChartColumnIcon : TableIcon;
  const toggleLabel = t(isTable ? 'card.viewAsChart' : 'card.viewAsTable');

  return (
    <DataCard
      {...card}
      isEmpty={(answer) => rowsOf(answer).length === 0}
      action={
        <>
          {action}
          {hasRows && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={toggleLabel}
              title={toggleLabel}
              onClick={() => {
                setIsTable(!isTable);
              }}
            >
              <Icon />
            </Button>
          )}
        </>
      }
    >
      {(answer) =>
        isTable ? (
          <ChartTable label={card.title} columns={columns(answer)} rows={rowsOf(answer)} />
        ) : (
          children(rowsOf(answer), answer)
        )
      }
    </DataCard>
  );
}
