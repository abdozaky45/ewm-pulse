import type { Size } from './simulation/catalog.ts';
import { Simulation } from './simulation/simulation.ts';
import { startOf } from './simulation/time.ts';

/** How much of a product was in a storage type at the end of a day. */
export interface DailyStock {
  readonly warehouseCode: string;
  /** Such as `2026-03-18`. */
  readonly day: string;
  readonly storageTypeCode: string;
  readonly productCode: string;
  readonly unit: string;
  readonly quantity: number;
  readonly binCount: number;
}

/**
 * The stock on days in the past. SAP can't tell that, and neither can the mock when it plays SAP. This is for a demo,
 * whose history would otherwise begin when it is started.
 */
export function stockHistoryOf(
  { seed, size }: { readonly seed: number; readonly size: Size },
  days: readonly string[],
): DailyStock[] {
  const simulation = new Simulation(seed, size);

  return days.flatMap((day) => {
    const endOfDay = Date.parse(day) + startOf(1);
    return simulation.at(endOfDay).flatMap(({ warehouse, stock }) => {
      const groups = Map.groupBy(stock, ({ place, product }) =>
        [place.storageType, product.code].join('/'),
      );
      return Array.from(groups.values(), ([first, ...rest]) => {
        const items = first ? [first, ...rest] : [];
        return {
          warehouseCode: warehouse.code,
          day,
          storageTypeCode: first?.place.storageType ?? '',
          productCode: first?.product.code ?? '',
          unit: 'PC',
          quantity: items.reduce((sum, { quantity }) => sum + quantity, 0),
          binCount: new Set(items.map(({ place }) => place.bin)).size,
        };
      });
    });
  });
}
