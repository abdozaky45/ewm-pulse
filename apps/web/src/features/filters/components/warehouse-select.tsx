import { t } from '@/shared/i18n';
import { NativeSelect, NativeSelectOption } from '@/shared/ui/native-select';

import { useWarehouses } from '../api/use-warehouses';
import { useFilters } from '../hooks/use-filters';
import { UnusedFilter } from './unused-filter';

interface WarehouseSelectProps {
  /** On a page that doesn't depend on it. */
  unusedBecause?: string | undefined;
}

export function WarehouseSelect({ unusedBecause }: WarehouseSelectProps) {
  const { warehouseCode, setWarehouseCode } = useFilters();
  const { data: warehouses, isError } = useWarehouses();
  const isKnown = warehouses?.some((warehouse) => warehouse.warehouseCode === warehouseCode);

  if (unusedBecause !== undefined) {
    const value = warehouseCode ?? t('filters.allWarehouses');
    const name = t('filters.warehouseIs', { warehouse: value });
    return <UnusedFilter name={name} value={value} reason={unusedBecause} />;
  }
  return (
    <NativeSelect
      size="sm"
      aria-label={t('filters.warehouse')}
      value={warehouseCode ?? ''}
      onChange={({ target }) => {
        setWarehouseCode(target.value || undefined);
      }}
    >
      <NativeSelectOption value="">{t('filters.allWarehouses')}</NativeSelectOption>
      {/* It can come from an old link, or the list has not loaded. It must be there, or "all" would seem to be on. */}
      {warehouseCode !== undefined && !isKnown && (
        <NativeSelectOption value={warehouseCode}>
          {warehouses ? t('filters.warehouseNotFound', { code: warehouseCode }) : warehouseCode}
        </NativeSelectOption>
      )}
      {warehouses?.map(({ warehouseCode: code }) => (
        <NativeSelectOption key={code} value={code}>
          {code}
        </NativeSelectOption>
      ))}
      {isError && <NativeSelectOption disabled>{t('filters.warehousesFailed')}</NativeSelectOption>}
    </NativeSelect>
  );
}
