import { cn } from 'cn';
import { CalendarIcon, CheckIcon, ChevronDownIcon } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';

import { t } from '@/shared/i18n';
import { Button } from '@/shared/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { Skeleton } from '@/shared/ui/skeleton';

import { useFilters } from '../hooks/use-filters';
import { type DateRange, labelOf, RANGE_PRESETS } from '../lib/filter-params';
import { UnusedFilter } from './unused-filter';

/** Loaded later, because it asks the sync feature for the time zone, which would then be in the first chunk. */
const CustomRangeForm = lazy(async () => ({
  default: (await import('./custom-range-form')).CustomRangeForm,
}));

interface RangePickerProps {
  /** On a page that doesn't depend on it. */
  unusedBecause?: string | undefined;
}

export function RangePicker({ unusedBecause }: RangePickerProps) {
  const { range, setRange } = useFilters();
  const [isOpen, setIsOpen] = useState(false);
  const label = labelOf(range);
  const name = t('filters.rangeIs', { range: label });

  const choose = (next: DateRange) => {
    setRange(next);
    setIsOpen(false);
  };

  if (unusedBecause !== undefined) {
    return <UnusedFilter name={name} value={label} reason={unusedBecause} />;
  }
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" aria-label={name} className="border-input font-normal">
          <CalendarIcon aria-hidden className="text-muted-foreground" />
          <span className="max-w-44 truncate lg:max-w-none">{label}</span>
          <ChevronDownIcon aria-hidden className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="p-0" aria-label={t('filters.range')}>
        <ul className="p-1.5">
          {RANGE_PRESETS.map((preset) => {
            const isSelected = 'preset' in range && range.preset === preset;
            return (
              <li key={preset}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={isSelected}
                  className="w-full justify-start font-normal"
                  onClick={() => {
                    choose({ preset });
                  }}
                >
                  <CheckIcon aria-hidden className={cn(!isSelected && 'invisible')} />
                  {t(`range.${preset}`)}
                </Button>
              </li>
            );
          })}
        </ul>
        <div className="border-t p-4">
          <Suspense fallback={<Skeleton className="h-24" />}>
            <CustomRangeForm range={range} onApply={choose} />
          </Suspense>
        </div>
      </PopoverContent>
    </Popover>
  );
}
