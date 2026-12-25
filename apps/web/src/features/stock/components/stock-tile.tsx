import type { Filters } from '@/features/filters';
import { KpiTile } from '@/shared/charts/kpi-tile';
import { formatNumber } from '@/shared/lib/format';

import { useStock } from '../api/use-stock';
import { stockIn } from '../lib/stock-unit';

interface StockTileProps extends Filters {
  unit: string | null;
}

/** How much there is of everything, in one unit. */
export function StockTile({ unit, ...filters }: StockTileProps) {
  return (
    <KpiTile
      label="Total stock"
      query={useStock(filters)}
      value={(data) => stockIn(data, unit)?.quantity ?? null}
      format={formatNumber}
      note={(data) => {
        const shownUnit = stockIn(data, unit)?.unit;
        return { text: shownUnit ? `In ${shownUnit}, right now` : 'There is no stock right now' };
      }}
    />
  );
}
