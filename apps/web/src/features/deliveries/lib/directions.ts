import type { Schemas } from '@ewm-pulse/contracts';

import type { ChartSeries } from '@/shared/charts/chart-series';
import { t } from '@/shared/i18n';

type Deliveries = Pick<Schemas['DeliveriesDto'], 'inbound' | 'outbound'>;

export interface DirectionRow {
  readonly group: string;
  readonly inbound: number;
  readonly outbound: number;
}

/** The same colours in every chart about deliveries. */
export function directionSeries(): ChartSeries<DirectionRow>[] {
  return [
    { key: 'inbound', label: t('deliveries.inbound'), color: 1 },
    { key: 'outbound', label: t('deliveries.outbound'), color: 2 },
  ];
}

/** One group of deliveries, counted for both directions. */
export function countBoth(
  { inbound, outbound }: Deliveries,
  group: string,
  count: (deliveries: Schemas['OpenDeliveriesDto']) => number,
): DirectionRow {
  return { group, inbound: count(inbound), outbound: count(outbound) };
}

export function hasAny({ inbound, outbound }: DirectionRow): boolean {
  return inbound > 0 || outbound > 0;
}
