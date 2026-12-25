import { t } from '@/shared/i18n';

import type { UnusedFilters } from '../lib/unused-filters';
import { RangePicker } from './range-picker';
import { WarehouseSelect } from './warehouse-select';

/** Which warehouse and which time the whole page is about. */
export function FilterBar({ unused = {} }: { unused?: UnusedFilters | undefined }) {
  return (
    <div
      role="group"
      aria-label={t('filters.label')}
      className="flex flex-wrap items-center gap-2 md:flex-nowrap"
    >
      <WarehouseSelect unusedBecause={unused.warehouse && t(unused.warehouse)} />
      <RangePicker unusedBecause={unused.range && t(unused.range)} />
    </div>
  );
}
