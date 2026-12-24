import type { Numbering } from './numbering.ts';
import type { Random } from './random.ts';
import { HOUR, MINUTE, wholeSecond } from './time.ts';
import type { Order, Task } from './work.ts';

const MOST_TASKS_PER_ORDER = 5;

export interface OrderPlan {
  readonly tasks: readonly Omit<Task, 'number' | 'confirmedAt'>[];
  readonly createdAt: number;
  readonly latestStartAt?: number;
  /** For example `INBOUND`. */
  readonly queue: string;
  readonly area: string;
  /** How likely it is that somebody forgets the order for some hours. */
  readonly delays: number;
}

/** Splits work into orders and decides who does it when. One worker does the tasks one by one. */
export function planOrders(plan: OrderPlan, numbering: Numbering, random: Random): Order[] {
  const orders: Order[] = [];

  for (let start = 0; start < plan.tasks.length; start += MOST_TASKS_PER_ORDER) {
    const createdAt = wholeSecond(plan.createdAt);
    const wait = random.between(10, 180) * MINUTE;
    const delay = random.chance(plan.delays) ? random.between(4, 14) * HOUR : 0;
    const startedAt = wholeSecond(createdAt + wait + delay);

    let time = startedAt;
    const tasks = plan.tasks.slice(start, start + MOST_TASKS_PER_ORDER).map((task): Task => {
      time = wholeSecond(time + random.between(2, 9) * MINUTE);
      return { ...task, number: numbering.task(), confirmedAt: time };
    });

    orders.push({
      number: numbering.order(),
      area: plan.area,
      queue: plan.queue,
      resource: `FORKLIFT-${String(random.integer(1, 9))}`,
      createdAt,
      startedAt,
      latestStartAt: plan.latestStartAt,
      confirmedAt: time,
      tasks,
    });
  }
  return orders;
}
