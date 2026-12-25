import { type Catalog, GOODS_ISSUE, type Warehouse } from './catalog.ts';
import { daysLate } from './delays.ts';
import { Numbering } from './numbering.ts';
import { planOrders, tasksToDo } from './plan-orders.ts';
import { randomFor } from './random.ts';
import { DAY, HOUR, MINUTE, startOf, timeOfDay, wholeSecond } from './time.ts';
import type { Order, Outbound, Pallet, Pick } from './work.ts';

/** What leaves on a day: all goods on the given pallets, spread over several deliveries. */
export function planOutbound(
  catalog: Catalog,
  warehouse: Warehouse,
  day: number,
  pallets: readonly Pallet[],
): { deliveries: Outbound[]; orders: Order[] } {
  const random = randomFor(catalog.seed, 'outbound', warehouse.code, day);
  const numbering = new Numbering(day, warehouse.index, 'outbound');

  const portions = pallets
    .flatMap((pallet) => {
      const count = random.integer(1, 3);
      const share = Math.floor(pallet.quantity / count);
      return Array.from({ length: count }, (_, index) => ({
        pallet,
        quantity: index === 0 ? pallet.quantity - share * (count - 1) : share,
        position: random.between(0, 1),
      }));
    })
    .sort((a, b) => a.position - b.position);

  const deliveries: Outbound[] = [];
  const orders: Order[] = [];

  while (portions.length > 0) {
    const number = numbering.delivery();
    const departureAt = startOf(day) + timeOfDay(random, 10, 20);
    const content = portions.splice(0, random.integer(1, 6));

    const picking = planOrders(
      {
        tasks: content.map(({ pallet, quantity }, index) => ({
          kind: 'picking' as const,
          product: pallet.product,
          quantity,
          missing: random.chance(0.03) ? random.integer(1, Math.ceil(quantity / 10)) : 0,
          from: (pallet.move ?? pallet.putaway).to,
          to: GOODS_ISSUE,
          handlingUnit: pallet.handlingUnit,
          delivery: { number, item: String((index + 1) * 10) },
        })),
        createdAt: departureAt - random.between(4, 8) * HOUR,
        latestStartAt: departureAt - 90 * MINUTE,
        queue: 'OUTBOUND',
        area: 'RACK',
        delays: 0.06,
      },
      numbering,
      random,
    );
    orders.push(...picking);

    const picked = tasksToDo(picking);
    const lastPick = Math.max(...picked.map(({ finishedAt }) => finishedAt));
    // The truck waits for goods that are late.
    const issuedAt = wholeSecond(Math.max(lastPick, departureAt - 40 * MINUTE) + 20 * MINUTE);
    // Sometimes the truck itself is late, or has no room for everything. The goods then wait at the gate.
    const late = daysLate(randomFor(catalog.seed, 'late', number), content.length);
    deliveries.push({
      number,
      partner: `CUST-${String(random.integer(1, 40)).padStart(2, '0')}`,
      createdAt: wholeSecond(startOf(day - 1) + random.between(12, 20) * HOUR),
      plannedIssueAt: departureAt - 30 * MINUTE,
      departureAt,
      arrivalAt: departureAt + random.integer(12, 36) * HOUR,
      items: content.map(({ pallet }, index) => ({
        number: String((index + 1) * 10),
        pick: { pallet, task: picked[index] } as Pick,
        issuedAt: issuedAt + (late[index] ?? 0) * DAY,
      })),
    });
  }
  return { deliveries, orders };
}
