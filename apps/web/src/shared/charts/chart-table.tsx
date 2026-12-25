import { cn } from 'cn';

import { t } from '@/shared/i18n';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

export interface ChartColumn<Row> {
  readonly label: string;
  readonly value: (row: Row) => string;
}

interface ChartTableProps<Row> {
  /** The title of the chart. */
  label: string;
  /** The first one names the row, the others are numbers. */
  columns: readonly ChartColumn<Row>[];
  rows: readonly Row[];
}

/** The numbers of a chart, for everybody who can't see it or wants to know exactly. */
export function ChartTable<Row>({ label, columns, rows }: ChartTableProps<Row>) {
  return (
    <Table
      aria-label={label}
      containerProps={{
        // Somebody without a mouse needs the focus on it to scroll.
        tabIndex: 0,
        role: 'region',
        'aria-label': t('card.scrollable', { title: label }),
        className:
          'max-h-72 overflow-y-auto outline-none focus-visible:ring-ring focus-visible:ring-2 rounded-md',
      }}
    >
      <TableHeader className="bg-card sticky top-0">
        <TableRow>
          {columns.map((column, index) => (
            <TableHead key={column.label} className={cn(index > 0 && 'text-right')}>
              {column.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row, rowIndex) => (
          // The rows of a chart have no ID, and they never move.
          <TableRow key={rowIndex}>
            {columns.map((column, index) =>
              index === 0 ? (
                <th
                  key={column.label}
                  scope="row"
                  className="px-3 py-2 text-left font-normal whitespace-nowrap"
                >
                  {column.value(row)}
                </th>
              ) : (
                <TableCell key={column.label} className="py-2 text-right tabular-nums">
                  {column.value(row)}
                </TableCell>
              ),
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
