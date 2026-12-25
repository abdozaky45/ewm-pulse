import { NativeSelect, NativeSelectOption } from '@/shared/ui/native-select';

import { useWarehouses } from '../api/use-warehouses';
import { useFilters } from '../hooks/use-filters';

export function WarehouseSelect() {
  const { warehouseCode, setWarehouseCode } = useFilters();
  const { data: warehouses, isError } = useWarehouses();
  const isKnown = warehouses?.some((warehouse) => warehouse.warehouseCode === warehouseCode);

  return (
    <NativeSelect
      size="sm"
      aria-label="Warehouse"
      value={warehouseCode ?? ''}
      onChange={({ target }) => {
        setWarehouseCode(target.value || undefined);
      }}
    >
      <NativeSelectOption value="">All warehouses</NativeSelectOption>
      {/* It can come from an old link, or the list has not loaded. It must be there, or "all" would seem to be on. */}
      {warehouseCode !== undefined && !isKnown && (
        <NativeSelectOption value={warehouseCode}>
          {warehouses ? `${warehouseCode} (not found)` : warehouseCode}
        </NativeSelectOption>
      )}
      {warehouses?.map(({ warehouseCode: code }) => (
        <NativeSelectOption key={code} value={code}>
          {code}
        </NativeSelectOption>
      ))}
      {isError && (
        <NativeSelectOption disabled>The warehouses could not be loaded</NativeSelectOption>
      )}
    </NativeSelect>
  );
}
