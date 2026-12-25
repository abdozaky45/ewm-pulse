import type * as React from 'react';
import { cn } from 'cn';

interface TableProps extends React.ComponentProps<'table'> {
  /** For the element that scrolls, for example to limit the height. */
  containerProps?: React.ComponentProps<'div'>;
}

/** Scrolls sideways inside its container when the screen is too narrow for it. */
function Table({ className, containerProps, ...props }: TableProps) {
  return (
    <div
      data-slot="table-container"
      {...containerProps}
      className={cn('relative w-full overflow-x-auto', containerProps?.className)}
    >
      <table
        data-slot="table"
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn('[&_tr]:border-b', className)} {...props} />;
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return <tr data-slot="table-row" className={cn('border-b', className)} {...props} />;
}

interface CellProps {
  /** For a column of numbers. The units then stand below each other. */
  isNumber?: boolean;
}

/** On the right in both languages, because digits run from left to right in Arabic, too. */
const NUMBER = 'text-end tabular-nums rtl:text-start';

function TableHead({
  className,
  isNumber = false,
  ...props
}: React.ComponentProps<'th'> & CellProps) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn(
        'h-10 px-3 text-start align-middle font-medium whitespace-nowrap text-muted-foreground',
        isNumber && NUMBER,
        className,
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  isNumber = false,
  ...props
}: React.ComponentProps<'td'> & CellProps) {
  return (
    <td
      data-slot="table-cell"
      className={cn('px-3 py-2.5 align-top whitespace-nowrap', isNumber && NUMBER, className)}
      {...props}
    />
  );
}

export { Table, TableHeader, TableBody, TableHead, TableRow, TableCell };
