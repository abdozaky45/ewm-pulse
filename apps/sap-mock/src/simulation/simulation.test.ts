import { describe, expect, it } from 'vitest';

import { type Size, SIZES } from './catalog.ts';
import { MAX_DAYS_LATE } from './delays.ts';
import { Simulation, type Snapshot } from './simulation.ts';
import { DAY, HOUR } from './time.ts';
import type { Order } from './work.ts';

const WEDNESDAY = Date.parse('2026-03-18T11:00:00Z');

function tasksOf({ orders }: Snapshot) {
  return orders.flatMap(({ tasks }) => tasks);
}

function openTasksAt(simulation: Simulation, time: number): number {
  return simulation
    .at(time)
    .flatMap(tasksOf)
    .filter(({ finishedAt }) => finishedAt > time).length;
}

describe('the same seed', () => {
  it('gives the same data after a restart', () => {
    expect(new Simulation(7, 'small').at(WEDNESDAY)).toEqual(
      new Simulation(7, 'small').at(WEDNESDAY),
    );
  });

  it('keeps every document as it is while time passes, whenever the simulation was started', () => {
    const later = WEDNESDAY + 5 * DAY;
    const documentsOf = (snapshots: Snapshot[]) =>
      snapshots.flatMap(({ warehouse, orders, inbound, outbound }) =>
        [
          ...orders,
          ...outbound,
          ...inbound.map((delivery) => ({ ...delivery, createdAt: delivery.announcedAt })),
        ].map((document) => [`${warehouse.code}/${document.number}`, document] as const),
      );
    const running = new Simulation(7, 'small');
    running.at(WEDNESDAY);
    const known = new Map(documentsOf(running.at(later)));

    const documents = documentsOf(new Simulation(7, 'small').at(WEDNESDAY)).filter(
      ([, { createdAt }]) => createdAt > later - 29 * DAY,
    );

    expect(documents.length).toBeGreaterThan(400);
    for (const [key, document] of documents) {
      expect(known.get(key)).toEqual(document);
    }
  });

  it('is what makes the difference', () => {
    expect(new Simulation(7, 'small').at(WEDNESDAY)).not.toEqual(
      new Simulation(8, 'small').at(WEDNESDAY),
    );
  });
});

it('has a month of history and something to do during the day', () => {
  const snapshots = new Simulation(1, 'medium').at(WEDNESDAY);
  const orders = snapshots.flatMap((snapshot) => snapshot.orders);

  expect(Math.min(...orders.map(({ createdAt }) => createdAt))).toBeLessThan(WEDNESDAY - 28 * DAY);
  expect(Math.max(...orders.map(({ createdAt }) => createdAt))).toBeLessThanOrEqual(WEDNESDAY);
  expect(openTasksAt(new Simulation(1, 'medium'), WEDNESDAY)).toBeGreaterThan(10);
});

it('makes progress at every hour of the week, but most of it during the day', () => {
  const times = new Simulation(1, 'medium')
    .at(WEDNESDAY + 9 * DAY)
    .flatMap(({ orders }) => orders)
    .flatMap(({ createdAt, tasks }) => [createdAt, ...tasks.map((task) => task.finishedAt)]);
  const between = (from: number, until: number) =>
    times.filter((time) => time >= from && time < until).length;

  for (let hour = 0; hour < 7 * 24; hour += 2) {
    const start = WEDNESDAY + hour * HOUR;
    expect(between(start, start + 2 * HOUR)).toBeGreaterThan(0);
  }
  const [day, night] = [between(WEDNESDAY, WEDNESDAY + 6 * HOUR), WEDNESDAY + 11 * HOUR];
  expect(day).toBeGreaterThan(3 * between(night, night + 6 * HOUR));
});

it('finishes the open tasks as time passes', () => {
  const simulation = new Simulation(1, 'medium');
  const open = simulation
    .at(WEDNESDAY)
    .flatMap(tasksOf)
    .filter(({ finishedAt }) => finishedAt > WEDNESDAY);

  expect(open.filter(({ finishedAt }) => finishedAt > WEDNESDAY + HOUR).length).toBeLessThan(
    open.length,
  );
  expect(open.every(({ finishedAt }) => finishedAt < WEDNESDAY + 2 * DAY)).toBe(true);
});

it('replaces a canceled order by another one with the same tasks', () => {
  const orders = new Simulation(1, 'medium').at(WEDNESDAY).flatMap((snapshot) => snapshot.orders);
  const canceled = orders.filter((order) => order.isCanceled);
  const contentOf = ({ tasks }: Order) =>
    tasks.map(({ kind, handlingUnit, quantity, from, to }) =>
      JSON.stringify([kind, handlingUnit, quantity, from, to]),
    );

  expect(canceled.length).toBeGreaterThan(orders.length * 0.03);
  expect(canceled.length).toBeLessThan(orders.length * 0.08);
  for (const order of canceled.filter(({ finishedAt }) => finishedAt <= WEDNESDAY)) {
    expect(orders).toContainEqual(
      expect.objectContaining({ isCanceled: false, createdAt: order.finishedAt }),
    );
    const replacements = orders.filter((it) => !it.isCanceled && it.createdAt === order.finishedAt);
    expect(replacements.map(contentOf)).toContainEqual(contentOf(order));
  }
});

describe('late deliveries', () => {
  const snapshots = new Simulation(1, 'medium').at(WEDNESDAY);
  /** Of each delivery that is not finished: when it was due, and how many of its items are done. */
  const open = {
    inbound: snapshots.flatMap(({ inbound }) =>
      inbound.map(({ plannedAt, items }) => ({
        dueAt: plannedAt,
        items: items.map(({ pallets }) =>
          pallets.every(({ putaway }) => putaway.finishedAt <= WEDNESDAY),
        ),
      })),
    ),
    outbound: snapshots.flatMap(({ outbound }) =>
      outbound.map(({ plannedIssueAt, items }) => ({
        dueAt: plannedIssueAt,
        items: items.map(({ issuedAt }) => issuedAt <= WEDNESDAY),
      })),
    ),
  };

  it.each(['inbound', 'outbound'] as const)(
    '%s: some are overdue, by hours, days and a week, and some are partly done',
    (direction) => {
      const unfinished = open[direction].filter(({ items }) => items.includes(false));
      const overdueFor = unfinished
        .map(({ dueAt }) => (WEDNESDAY - dueAt) / DAY)
        .filter((days) => days > 0);

      expect(overdueFor.filter((days) => days > 1).length).toBeGreaterThan(2);
      expect(overdueFor.filter((days) => days > 3).length).toBeGreaterThan(0);
      expect(Math.max(...overdueFor)).toBeLessThan(MAX_DAYS_LATE + 1);
      expect(unfinished.filter(({ items }) => items.includes(true)).length).toBeGreaterThan(0);
      // Most of the work is still on time.
      expect(overdueFor.length).toBeLessThan(open[direction].length * 0.1);
    },
  );
});

describe.each(Object.keys(SIZES) as Size[])('the %s size', (size) => {
  // Different hours of different days, over more than two cycles of the rack.
  const times = Array.from({ length: 24 }, (_, index) => WEDNESDAY + index * (DAY + HOUR));
  const simulation = new Simulation(3, size);
  const snapshots = times.flatMap((time) => simulation.at(time));

  it('never has two pallets in one bin', () => {
    for (const { stock } of snapshots) {
      const bins = stock.filter(({ place }) => place.section !== '').map(({ place }) => place.bin);
      expect(new Set(bins).size).toBe(bins.length);
    }
  });

  it('has only stock that is there, in bins that exist', () => {
    for (const { stock, bins, now } of snapshots) {
      const known = new Set(bins.map(({ place }) => place.bin));
      expect(stock.every(({ quantity }) => quantity > 0)).toBe(true);
      expect(stock.every(({ place }) => known.has(place.bin))).toBe(true);
      expect(stock.every(({ receivedAt }) => receivedAt <= now)).toBe(true);
    }
  });

  it('gives every document, task and stock item a number of its own', () => {
    for (const snapshot of snapshots) {
      const { inbound, outbound, orders, stock } = snapshot;
      const numbers = [inbound, outbound, orders, tasksOf(snapshot)].map((documents) =>
        documents.map(({ number }) => number),
      );
      for (const list of [...numbers, stock.map(({ key }) => key)]) {
        expect(new Set(list).size).toBe(list.length);
      }
    }
  });

  it('moves goods only out of bins that have enough of them', () => {
    const orders = snapshots.flatMap(({ warehouse, orders }) =>
      orders.map((order) => [`${warehouse.code}/${order.number}`, order] as const),
    );
    const tasks = [...new Map(orders)].flatMap(([key, { tasks }]) =>
      tasks.map((task) => ({ warehouse: key.split('/')[0], ...task })),
    );
    const pallets = Map.groupBy(tasks, (task) => `${String(task.warehouse)}/${task.handlingUnit}`);

    for (const steps of pallets.values()) {
      const putaway = steps.find(({ kind, isCanceled }) => kind === 'putaway' && !isCanceled);
      const picks = steps.filter(({ kind, isCanceled }) => kind === 'picking' && !isCanceled);
      if (!putaway || picks.length === 0) {
        continue;
      }
      expect(picks.every(({ finishedAt }) => finishedAt > putaway.finishedAt)).toBe(true);
      expect(picks.reduce((sum, { quantity }) => sum + quantity, 0)).toBeLessThanOrEqual(
        putaway.quantity,
      );
    }
  });
});
