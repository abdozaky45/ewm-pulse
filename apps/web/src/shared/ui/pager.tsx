import type { Schemas } from '@ewm-pulse/contracts';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { formatNumber } from '@/shared/lib/format';

import { Button } from './button';

interface PagerProps {
  /** As the API sent it. */
  pagination: Schemas['PaginationDto'];
  /** What the list has, such as "runs". */
  itemsLabel: string;
  onPageChange: (page: number) => void;
}

/** Goes through the pages of a list. */
export function Pager({ pagination, itemsLabel, onPageChange }: PagerProps) {
  const { page, totalItems, totalPages } = pagination;

  return (
    <nav
      aria-label={`Pages of ${itemsLabel}`}
      className="flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <p role="status" className="text-muted-foreground">
        Page {formatNumber(page)} of {formatNumber(Math.max(totalPages, 1))} ·{' '}
        {formatNumber(totalItems)} {itemsLabel}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => {
            onPageChange(page - 1);
          }}
        >
          <ChevronLeftIcon aria-hidden />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => {
            onPageChange(page + 1);
          }}
        >
          Next
          <ChevronRightIcon aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
