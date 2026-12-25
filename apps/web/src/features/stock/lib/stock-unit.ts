import type { Schemas } from '@ewm-pulse/contracts';

/** The stock in the chosen unit, or in the most used one when there is no such unit (any more). */
export function stockIn(
  { units }: Pick<Schemas['StockDto'], 'units'>,
  unit: string | null,
): Schemas['StockInUnitDto'] | undefined {
  return units.find((item) => item.unit === unit) ?? units[0];
}
