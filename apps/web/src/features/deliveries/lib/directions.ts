import type { Schemas } from '@ewm-pulse/contracts';

type Deliveries = Pick<Schemas['DeliveriesDto'], 'inbound' | 'outbound'>;

/** The same colours in every chart about deliveries. */
export const DIRECTIONS = [
  { key: 'inbound', label: 'Inbound', color: 1 },
  { key: 'outbound', label: 'Outbound', color: 2 },
] as const;

export interface DirectionRow {
  readonly group: string;
  readonly inbound: number;
  readonly outbound: number;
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
