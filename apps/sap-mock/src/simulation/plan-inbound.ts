import { BIN_GROUPS, type Catalog, GOODS_RECEIPT, type Place, type Warehouse } from './catalog.ts';
import { daysLate } from './delays.ts';
import { Numbering } from './numbering.ts';
import { planOrders, tasksToDo } from './plan-orders.ts';
import { randomFor } from './random.ts';
import { DAY, HOUR, MINUTE, startOf, timeOfDay, weekdayOf, wholeSecond } from './time.ts';
import type { Inbound, Order, Pallet, Task } from './work.ts';

/** Share of a normal day's work, from Sunday to Saturday. */
const WORKLOAD = [0.4, 1.15, 1, 1, 1, 0.9, 0.4];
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
    const appointment = startOf(day) + timeOfDay(random, 6, 15);
    const arrivedAt = wholeSecond(appointment + random.between(-20, 90) * MINUTE);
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

    const late = daysLate(randomFor(catalog.seed, 'late', number), items.length);
    // The first goods come on this day, whenever they should have come. Goods that are later have a truck of their own.
    const daysTooLate = Math.min(...late);
    const arrivals = items.map((item, index) => ({
      ...item,
      receivedAt: arrivedAt + ((late[index] ?? 0) - daysTooLate) * DAY,
    }));
    const trucks = Map.groupBy(arrivals, ({ receivedAt }) => receivedAt);
    const putaway = [...trucks].flatMap(([receivedAt, goods]) =>
      planOrders(
        {
          tasks: goods.flatMap(({ tasks }) => tasks),
          createdAt: receivedAt + random.between(2, 10) * MINUTE,
          queue: 'INBOUND',
          area: 'RACK',
          delays: 0.05,
        },
        numbering,
        random,
      ),
    );
    orders.push(...putaway);
    const done = tasksToDo(putaway);

    deliveries.push({
      number,
      partner: `SUPP-${String(random.integer(1, 12)).padStart(2, '0')}`,
      announcedAt: wholeSecond(startOf(day - daysTooLate - 1) + random.between(8, 16) * HOUR),
      plannedAt: appointment - daysTooLate * DAY,
      items: arrivals.map(({ tasks, ...item }) => ({
        ...item,
        pallets: done.splice(0, tasks.length).map((task): Pallet => {
          // What comes later than the rest is not there yet when the others are moved.
          const canMove = item.receivedAt === arrivedAt && random.chance(0.15);
          const target = canMove ? spare.shift() : undefined;
          const moving = target ? planMove(task, target) : [];
          orders.push(...moving);
          return {
            handlingUnit: task.handlingUnit,
            product: task.product,
            quantity: task.quantity,
            receivedAt: item.receivedAt,
            putaway: task,
            move: tasksToDo(moving)[0],
          };
        }),
      })),
    });
  }
  return { deliveries, orders };

  function planMove(putaway: Task, to: Place): Order[] {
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
    );
  }
}

function nextOf(bins: Place[]): Place {
  const bin = bins.shift();
  if (!bin) {
    throw new Error('A day brings more pallets than there are bins for it');
  }
  return bin;
}
