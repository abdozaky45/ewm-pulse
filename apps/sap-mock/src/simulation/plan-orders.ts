import type { Numbering } from './numbering.ts';
import type { Random } from './random.ts';
import { HOUR, MINUTE, wholeSecond } from './time.ts';
import type { Order, Task } from './work.ts';

const MOST_TASKS_PER_ORDER = 5;
/** These shares are like those in SAP's sandbox. */
const CANCELED = 0.05;
const CONFIRMED_LATE = 0.06;

type TaskPlan = Omit<Task, 'number' | 'isCanceled' | 'finishedAt' | 'changedAt'>;

export interface OrderPlan {
  readonly tasks: readonly TaskPlan[];
  readonly createdAt: number;
  readonly latestStartAt?: number;
  /** For example `INBOUND`. */
  readonly queue: string;
  readonly area: string;
  /** How likely it is that somebody forgets the order for some hours. */
  readonly delays: number;
}

/**
 * Splits work into orders and decides who does it when. One worker does the tasks one by one. Some orders
 * are canceled, and then followed by another one with the same tasks, so the work still gets done.
 */
export function planOrders(plan: OrderPlan, numbering: Numbering, random: Random): Order[] {
  const orders: Order[] = [];

  for (let start = 0; start < plan.tasks.length; start += MOST_TASKS_PER_ORDER) {
    const tasks = plan.tasks.slice(start, start + MOST_TASKS_PER_ORDER);
    let createdAt = wholeSecond(plan.createdAt);

    if (random.chance(CANCELED)) {
      const canceled = planCanceledOrder({ ...plan, tasks, createdAt }, numbering, random);
      orders.push(canceled);
      createdAt = canceled.finishedAt;
    }
    orders.push(planOrder({ ...plan, tasks, createdAt }, numbering, random));
  }
  return orders;
}

/** Without the canceled ones, which move nothing. They are in the order of the plan. */
export function tasksToDo(orders: readonly Order[]): Task[] {
  return orders.filter(({ isCanceled }) => !isCanceled).flatMap(({ tasks }) => tasks);
}

function planOrder(plan: OrderPlan, numbering: Numbering, random: Random): Order {
  const { createdAt } = plan;
  const wait = random.between(10, 180) * MINUTE;
  const delay = random.chance(plan.delays) ? random.between(4, 14) * HOUR : 0;
  const startedAt = wholeSecond(createdAt + wait + delay);

  let time = startedAt;
  const tasks = plan.tasks.map((task): Task => {
    time = wholeSecond(time + random.between(2, 9) * MINUTE);
    return {
      ...task,
      number: numbering.task(),
      isCanceled: false,
      finishedAt: time,
      changedAt: Math.max(createdAt, time - lagOf(random)),
    };
  });
  return {
    ...describe(plan, numbering, random),
    startedAt,
    isCanceled: false,
    finishedAt: time,
    changedAt: time,
    tasks,
  };
}

function planCanceledOrder(plan: OrderPlan, numbering: Numbering, random: Random): Order {
  const { createdAt } = plan;
  const canceledAt = wholeSecond(createdAt + random.between(5, 60) * MINUTE);
  const isStarted = random.chance(0.6);
  const end = { isCanceled: true, finishedAt: canceledAt, changedAt: canceledAt };

  return {
    ...describe(plan, numbering, random),
    startedAt: isStarted ? wholeSecond((createdAt + canceledAt) / 2) : undefined,
    ...end,
    tasks: plan.tasks.map((task) => ({ ...task, number: numbering.task(), ...end })),
  };
}

function describe(
  { area, queue, createdAt, latestStartAt }: OrderPlan,
  numbering: Numbering,
  random: Random,
) {
  return {
    number: numbering.order(),
    area,
    queue,
    resource: `FORKLIFT-${String(random.integer(1, 9))}`,
    createdAt,
    latestStartAt,
  };
}

/**
 * How much earlier than the confirmation the last change of a task is. SAP has no difference for most tasks,
 * seconds or minutes for some, and more than an hour for a few.
 */
function lagOf(random: Random): number {
  if (!random.chance(CONFIRMED_LATE)) {
    return 0;
  }
  return random.chance(0.15) ? random.integer(20, 90) * MINUTE : random.integer(1, 240) * 1000;
}
