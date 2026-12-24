import {
  type Catalog,
  GOODS_ISSUE,
  GOODS_RECEIPT,
  type Place,
  type Product,
  type Warehouse,
} from './catalog.ts';
import { randomFor } from './random.ts';
import { DAY, HOUR } from './time.ts';
import type { Day, Pallet } from './work.ts';

/** When the goods on the shelves arrived, or up to two months later. A date, so that they get older. */
export const SHELVES_FILLED_AT = Date.UTC(2025, 0, 6);

export interface Stock {
  /** Unique within the warehouse. */
  readonly key: string;
  readonly place: Place;
  readonly product: Product;
  readonly quantity: number;
  readonly handlingUnit: string | undefined;
  readonly receivedAt: number;
}

/** What is left on the pallets, and what was picked but has not left yet. */
export function movingStock(days: readonly Day[], now: number): Stock[] {
  const picked = new Map<string, number>();
  const readyToLeave: Stock[] = [];

  for (const { number, issuedAt, items } of days.flatMap(({ outbound }) => outbound)) {
    for (const { pick, number: item } of items) {
      const { task, pallet } = pick;
      if (task.confirmedAt > now) {
        continue;
      }
      picked.set(pallet.handlingUnit, (picked.get(pallet.handlingUnit) ?? 0) + task.quantity);
      if (issuedAt > now) {
        readyToLeave.push({
          key: `${number}/${item}`,
          place: GOODS_ISSUE,
          product: pallet.product,
          quantity: task.quantity - task.missing,
          handlingUnit: undefined,
          receivedAt: pallet.receivedAt,
        });
      }
    }
  }

  const onPallets = days
    .flatMap(({ inbound }) => inbound)
    .flatMap(({ items }) => items.flatMap(({ pallets }) => pallets))
    .filter(({ receivedAt }) => receivedAt <= now)
    .map((pallet) => ({
      key: pallet.handlingUnit,
      place: placeOf(pallet, now),
      product: pallet.product,
      quantity: pallet.quantity - (picked.get(pallet.handlingUnit) ?? 0),
      handlingUnit: pallet.handlingUnit,
      receivedAt: pallet.receivedAt,
    }))
    .filter(({ quantity }) => quantity > 0);

  return [...onPallets, ...readyToLeave];
}

function placeOf({ putaway, move }: Pallet, now: number): Place {
  if (move && move.confirmedAt <= now) {
    return move.to;
  }
  return putaway.confirmedAt <= now ? putaway.to : GOODS_RECEIPT;
}

/** Slow-moving goods, which no task ever touches. */
export function shelfStock({ seed, products }: Catalog, warehouse: Warehouse): Stock[] {
  return warehouse.shelves.flatMap((place, index) => {
    const random = randomFor(seed, 'shelf', warehouse.code, index);
    if (random.chance(0.08)) {
      return [];
    }
    const product = random.pick(products);
    return {
      key: place.bin,
      place,
      product,
      quantity: random.integer(1, product.perPallet),
      handlingUnit: undefined,
      receivedAt: SHELVES_FILLED_AT + random.integer(0, 60) * DAY + 9 * HOUR,
    };
  });
}
