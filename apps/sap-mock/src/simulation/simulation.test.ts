import { describe, expect, it } from 'vitest';

import { type Size, SIZES } from './catalog.ts';
import { Simulation, type Snapshot } from './simulation.ts';
import { DAY, HOUR } from './time.ts';

const WEDNESDAY = Date.parse('2026-03-18T11:00:00Z');

function tasksOf({ orders }: Snapshot) {
  return orders.flatMap(({ tasks }) => tasks);
}

function openTasksAt(simulation: Simulation, time: number): number {
  return simulation
    .at(time)
    .flatMap(tasksOf)
    .filter(({ confirmedAt }) => confirmedAt > time).length;
}

describe('the same seed', () => {
  it('gives the same data after a restart', () => {
    expect(new Simulation(7, 'small').at(WEDNESDAY)).toEqual(
      new Simulation(7, 'small').at(WEDNESDAY),
    );
  });

  it('keeps every document as it is while time passes, whenever the simulation was started', () => {
    const later = WEDNESDAY + 5 * DAY;
    const running = new Simulation(7, 'small');
    running.at(WEDNESDAY);
    const known = new Map(
      running
        .at(later)
        .flatMap(({ warehouse, orders }) =>
          orders.map((order) => [`${warehouse.code}/${order.number}`, order]),
        ),
    );

    const orders = new Simulation(7, 'small')
      .at(WEDNESDAY)
      .flatMap(({ warehouse, orders }) =>
        orders
          .filter(({ createdAt }) => createdAt > later - 30 * DAY)
          .map((order) => [`${warehouse.code}/${order.number}`, order] as const),
      );

    expect(orders.length).toBeGreaterThan(200);
    for (const [key, order] of orders) {
      expect(known.get(key)).toEqual(order);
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
    .flatMap(({ createdAt, tasks }) => [createdAt, ...tasks.map((task) => task.confirmedAt)]);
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
    .filter(({ confirmedAt }) => confirmedAt > WEDNESDAY);

  expect(open.filter(({ confirmedAt }) => confirmedAt > WEDNESDAY + HOUR).length).toBeLessThan(
    open.length,
  );
  expect(open.every(({ confirmedAt }) => confirmedAt < WEDNESDAY + 2 * DAY)).toBe(true);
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
      const putaway = steps.find(({ kind }) => kind === 'putaway');
      const picks = steps.filter(({ kind }) => kind === 'picking');
      if (!putaway || picks.length === 0) {
        continue;
      }
      expect(picks.every(({ confirmedAt }) => confirmedAt > putaway.confirmedAt)).toBe(true);
      expect(picks.reduce((sum, { quantity }) => sum + quantity, 0)).toBeLessThanOrEqual(
        putaway.quantity,
      );
    }
  });
});
