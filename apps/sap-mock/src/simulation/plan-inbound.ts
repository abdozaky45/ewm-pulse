import { BIN_GROUPS, type Catalog, GOODS_RECEIPT, type Place, type Warehouse } from './catalog.ts';
import { Numbering } from './numbering.ts';
import { planOrders } from './plan-orders.ts';
import { randomFor } from './random.ts';
import { HOUR, MINUTE, startOf, weekdayOf, wholeSecond } from './time.ts';
import type { Inbound, Order, Pallet, Task } from './work.ts';

/** Share of a normal day's work, from Sunday to Saturday. */
const WORKLOAD = [0, 1.15, 1, 1, 1, 0.9, 0.4];
const DAYS_UNTIL_MOVE = 2;

/** What arrives on a day, where it is put away, and which pallets move to another bin later. */
export function planInbound(
  catalog: Catalog,
  warehouse: Warehouse,
  day: number,
): { deliveries: Inbound[]; orders: Order[] } {
  const random = randomFor(catalog.seed, 'inbound', warehouse.code, day);
  const numbering = new Numbering(day, warehouse.index, 'inbound');
  const moves = new Numbering(day + DAYS_UNTIL_MOVE, warehouse.index, 'moves');
  const { average, most, moved } = warehouse.palletsPerDay;

  const bins = warehouse.rack[day % BIN_GROUPS] ?? [];
  const arriving = bins.slice(0, most);
  const spare = bins.slice(most, most + moved);

  const workload = average * (WORKLOAD[weekdayOf(day)] ?? 0) * random.between(0.85, 1.15);
  let remaining = Math.min(Math.round(workload), most);
  const deliveries: Inbound[] = [];
  const orders: Order[] = [];

  while (remaining > 0) {
    const plannedAt = startOf(day) + 6 * HOUR + random.integer(0, 36) * 15 * MINUTE;
    const receivedAt = wholeSecond(plannedAt + random.between(-20, 90) * MINUTE);
    const number = numbering.delivery();
    const itemCount = random.integer(1, 4);
    const items = [];

    for (let item = 1; item <= itemCount && remaining > 0; item += 1) {
      const product = random.pick(catalog.products);
      const itemNumber = String(item * 10);
      const palletCount = Math.min(random.integer(1, 2), remaining);
      remaining -= palletCount;
      items.push({
        number: itemNumber,
        product,
        quantity: palletCount * product.perPallet,
        tasks: Array.from({ length: palletCount }, () => ({
          kind: 'putaway' as const,
          product,
          quantity: product.perPallet,
          missing: 0,
          from: GOODS_RECEIPT,
          to: nextOf(arriving),
          handlingUnit: numbering.handlingUnit(),
          delivery: { number, item: itemNumber },
        })),
      });
    }

    const putaway = planOrders(
      {
        tasks: items.flatMap(({ tasks }) => tasks),
        createdAt: receivedAt + random.between(2, 10) * MINUTE,
        queue: 'INBOUND',
        area: 'RACK',
        delays: 0.05,
      },
      numbering,
      random,
    );
    orders.push(...putaway);
    const done = putaway.flatMap(({ tasks }) => tasks);

    deliveries.push({
      number,
      partner: `SUPPLIER-${String(random.integer(1, 12)).padStart(2, '0')}`,
      announcedAt: wholeSecond(startOf(day - 1) + random.between(8, 16) * HOUR),
      plannedAt,
      receivedAt,
      items: items.map(({ tasks, ...item }) => ({
        ...item,
        pallets: done.splice(0, tasks.length).map((task): Pallet => {
          const target = random.chance(0.15) ? spare.shift() : undefined;
          const order = target && planMove(task, target);
          orders.push(...(order ? [order] : []));
          return {
            handlingUnit: task.handlingUnit,
            product: task.product,
            quantity: task.quantity,
            receivedAt,
            putaway: task,
            move: order?.tasks[0],
          };
        }),
      })),
    });
  }
  return { deliveries, orders };

  function planMove(putaway: Task, to: Place): Order | undefined {
    const createdAt = startOf(day + DAYS_UNTIL_MOVE) + random.between(8, 16) * HOUR;
    const task = {
      ...putaway,
      kind: 'internal' as const,
      from: putaway.to,
      to,
      delivery: undefined,
    };
    return planOrders(
      { tasks: [task], createdAt, queue: 'INTERNAL', area: 'RACK', delays: 0.05 },
      moves,
      random,
    )[0];
  }
}

function nextOf(bins: Place[]): Place {
  const bin = bins.shift();
  if (!bin) {
    throw new Error('A day brings more pallets than there are bins for it');
  }
  return bin;
}
