import { t } from '@/shared/i18n';

import { RangePicker } from './range-picker';
import { WarehouseSelect } from './warehouse-select';

/** Which warehouse and which time the whole page is about. */
export function FilterBar() {
  return (
    <div
      role="group"
      aria-label={t('filters.label')}
      className="flex flex-wrap items-center gap-2 md:flex-nowrap"
    >
      <WarehouseSelect />
      <RangePicker />
    </div>
  );
}
