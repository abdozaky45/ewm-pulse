import { percentOf } from './percentages';

export interface Utilization {
  readonly occupiedBins: number;
  readonly totalBins: number;
  /** `null` when there are no bins. */
  readonly percent: number | null;
}

export function utilizationOf(
  counts: readonly { readonly occupiedBins: number; readonly totalBins: number }[],
): Utilization {
  const occupiedBins = counts.reduce((sum, it) => sum + it.occupiedBins, 0);
  const totalBins = counts.reduce((sum, it) => sum + it.totalBins, 0);
  return { occupiedBins, totalBins, percent: percentOf(occupiedBins, totalBins) };
}
