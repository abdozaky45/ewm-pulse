import { ChevronDownIcon } from 'lucide-react';

import { Button } from '@/shared/ui/button';
import { Tooltip } from '@/shared/ui/tooltip';

interface UnusedFilterProps {
  /** For somebody who can't see which filter it is. */
  name: string;
  /** What the other pages show. */
  value: string;
  /** Why it changes nothing here. */
  reason: string;
}

/** In the place of a filter on a page that doesn't depend on it, so that the header stays the same on every page. */
export function UnusedFilter({ name, value, reason }: UnusedFilterProps) {
  return (
    <Tooltip content={reason}>
      {/* Not `disabled`, because then nobody could reach the reason. */}
      <Button
        variant="outline"
        size="sm"
        aria-disabled
        aria-label={name}
        className="border-input text-muted-foreground cursor-not-allowed! border-dashed font-normal shadow-none"
      >
        <span className="max-w-44 truncate opacity-70">{value}</span>
        <ChevronDownIcon aria-hidden className="opacity-30" />
      </Button>
    </Tooltip>
  );
}
