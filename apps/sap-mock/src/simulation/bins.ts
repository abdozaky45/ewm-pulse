import { GOODS_ISSUE, GOODS_RECEIPT, type Place, type Warehouse } from './catalog.ts';
import { SHELVES_FILLED_AT } from './stock.ts';
import { DAY, dayOf, HOUR, startOf } from './time.ts';
import type { Order } from './work.ts';

/** Each shelf bin is counted once in this many days, from 8:00 to 12:00. */
const COUNTING_CYCLE_DAYS = 60;
const COUNT_FROM = 8 * HOUR;
const COUNT_UNTIL = 12 * HOUR;

export interface Bin {
  readonly place: Place;
  readonly isBlockedForPutaway: boolean;
  readonly isBeingCounted: boolean;
  readonly lastMovementAt: number | undefined;
  /** Stock movements don't count, because we don't know whether they do in SAP. */
  readonly changedAt: number;
}

export function binsOf(warehouse: Warehouse, orders: readonly Order[], now: number): Bin[] {
  const lastMovements = new Map<string, number>();
  for (const { from, to, finishedAt, isCanceled } of orders.flatMap(({ tasks }) => tasks)) {
    for (const { bin } of finishedAt <= now && !isCanceled ? [from, to] : []) {
      lastMovements.set(bin, Math.max(finishedAt, lastMovements.get(bin) ?? 0));
    }
  }

  const others = [...warehouse.rack.flat(), GOODS_RECEIPT, GOODS_ISSUE];
  return [
    ...others.map((place) => ({
      place,
      isBlockedForPutaway: false,
      isBeingCounted: false,
      lastMovementAt: lastMovements.get(place.bin),
      changedAt: SHELVES_FILLED_AT,
    })),
    ...warehouse.shelves.map((place, index) => ({
      place,
      isBlockedForPutaway: index % 50 === 7,
      lastMovementAt: undefined,
      ...lastCount(index, now),
    })),
  ];
}

function lastCount(index: number, now: number): Pick<Bin, 'isBeingCounted' | 'changedAt'> {
  const today = dayOf(now);
  const day = startOf(today - ((today - index) % COUNTING_CYCLE_DAYS));

  if (now >= day + COUNT_UNTIL) {
    return { isBeingCounted: false, changedAt: day + COUNT_UNTIL };
  }
  return now >= day + COUNT_FROM
    ? { isBeingCounted: true, changedAt: day + COUNT_FROM }
    : { isBeingCounted: false, changedAt: day - COUNTING_CYCLE_DAYS * DAY + COUNT_UNTIL };
}
