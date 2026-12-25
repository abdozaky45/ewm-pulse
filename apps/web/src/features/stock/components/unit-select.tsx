import { useId } from 'react';

import type { Filters } from '@/features/filters';
import { t } from '@/shared/i18n';
import { Label } from '@/shared/ui/label';
import { NativeSelect, NativeSelectOption } from '@/shared/ui/native-select';

import { useStock } from '../api/use-stock';
import { stockIn } from '../lib/stock-unit';

interface UnitSelectProps extends Filters {
  unit: string | null;
  onChange: (unit: string) => void;
}

/** Shown only when there is a choice. */
export function UnitSelect({ unit, onChange, ...filters }: UnitSelectProps) {
  const id = useId();
  const { data } = useStock(filters);
  if (!data || data.units.length < 2) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Label htmlFor={id}>{t('stock.unit')}</Label>
      <NativeSelect
        id={id}
        size="sm"
        value={stockIn(data, unit)?.unit}
        onChange={({ target }) => {
          onChange(target.value);
        }}
      >
        {data.units.map((item) => (
          <NativeSelectOption key={item.unit} value={item.unit}>
            {item.unit}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <p className="text-muted-foreground text-sm">{t('stock.unitHint')}</p>
    </div>
  );
}
