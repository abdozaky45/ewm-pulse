import { type Bin, binsOf } from './bins.ts';
import { type Catalog, createCatalog, DAYS_IN_RACK, type Size, type Warehouse } from './catalog.ts';
import { MAX_DAYS_LATE } from './delays.ts';
import { planInbound } from './plan-inbound.ts';
import { planOutbound } from './plan-outbound.ts';
import { movingStock, shelfStock, type Stock } from './stock.ts';
import { dayOf, startOf } from './time.ts';
import type { Day, Inbound, Order, Outbound } from './work.ts';

/** How far back the documents go. */
const DAYS_OF_HISTORY = 30;
/** Some documents are created up to two days before or after the day they belong to, and even more when it is late. */
const MARGIN_DAYS = 2 + MAX_DAYS_LATE;

/** One warehouse at one moment. Documents contain their future, so compare their times with `now`. */
export interface Snapshot {
  readonly now: number;
  readonly warehouse: Warehouse;
  readonly inbound: readonly Inbound[];
  readonly outbound: readonly Outbound[];
  readonly orders: readonly Order[];
  readonly stock: readonly Stock[];
  readonly bins: readonly Bin[];
}

/** Synthetic warehouses that are always at work. The same seed always gives the same data. */
export class Simulation {
  private readonly catalog: Catalog;
  private readonly arrivals = new Map<string, ReturnType<typeof planInbound>>();
  private readonly days = new Map<string, Day>();

  constructor(seed: number, size: Size) {
    this.catalog = createCatalog(seed, size);
  }

  get warehouses(): readonly Warehouse[] {
    return this.catalog.warehouses;
  }

  /** Every warehouse as it is at that time. */
  at(now: number): Snapshot[] {
    const today = dayOf(now);
    const firstMoment = startOf(today - DAYS_OF_HISTORY);
    const isKnown = (createdAt: number) => createdAt >= firstMoment && createdAt <= now;

    return this.warehouses.map((warehouse) => {
      const days = Array.from({ length: DAYS_OF_HISTORY + 2 * MARGIN_DAYS + 1 }, (_, index) =>
        this.day(warehouse, today - DAYS_OF_HISTORY - MARGIN_DAYS + index),
      );
      const orders = days.flatMap((day) => day.orders);
      return {
        now,
        warehouse,
        inbound: days.flatMap((day) => day.inbound).filter((it) => isKnown(it.announcedAt)),
        outbound: days.flatMap((day) => day.outbound).filter((it) => isKnown(it.createdAt)),
        orders: orders.filter((it) => isKnown(it.createdAt)),
        stock: [...movingStock(days, now), ...shelfStock(this.catalog, warehouse)],
        bins: binsOf(warehouse, orders, now),
      };
    });
  }

  private day(warehouse: Warehouse, day: number): Day {
    return cached(this.days, `${warehouse.code}/${String(day)}`, () => {
      const inbound = this.arrivalsOn(warehouse, day);
      const leaving = this.arrivalsOn(warehouse, day - DAYS_IN_RACK)
        .deliveries.flatMap(({ items }) => items)
        .flatMap(({ pallets }) => pallets);
      const outbound = planOutbound(this.catalog, warehouse, day, leaving);
      return {
        inbound: inbound.deliveries,
        outbound: outbound.deliveries,
        orders: [...inbound.orders, ...outbound.orders],
      };
    });
  }

  private arrivalsOn(warehouse: Warehouse, day: number): ReturnType<typeof planInbound> {
    return cached(this.arrivals, `${warehouse.code}/${String(day)}`, () =>
      planInbound(this.catalog, warehouse, day),
    );
  }
}

function cached<T>(cache: Map<string, T>, key: string, create: () => T): T {
  const value = cache.get(key) ?? create();
  cache.set(key, value);
  return value;
}
