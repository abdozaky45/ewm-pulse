import type { Schemas } from '@ewm-pulse/contracts';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { t } from '@/shared/i18n';

import { Button } from './button';

interface PagerProps {
  /** As the API sent it. */
  pagination: Schemas['PaginationDto'];
  /** What the list is, such as "Pages of the runs". */
  label: string;
  /** How many there are of what, such as "45 runs". */
  total: string;
  onPageChange: (page: number) => void;
}

/** Goes through the pages of a list. */
export function Pager({ pagination, label, total, onPageChange }: PagerProps) {
  const { page, totalPages } = pagination;

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p role="status" className="text-muted-foreground">
        {t('pager.position', { page, pages: Math.max(totalPages, 1) })} · {total}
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
          <ChevronLeftIcon aria-hidden className="rtl:-scale-x-100" />
          {t('pager.previous')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => {
            onPageChange(page + 1);
          }}
        >
          {t('pager.next')}
          <ChevronRightIcon aria-hidden className="rtl:-scale-x-100" />
        </Button>
      </div>
    </nav>
  );
}
