import { dayOf } from './time.ts';

const FIRST_DAY = dayOf(Date.UTC(2020, 0, 1));
const PER_DAY = 1000;

/** Each kind of work is planned on its own, so each has its own part of a day's numbers. */
const PARTS = {
  inbound: { first: 0, last: 299 },
  outbound: { first: 300, last: 899 },
  moves: { first: 900, last: 999 },
} as const;

/**
 * Document numbers that contain the day. A restarted mock gives every document the same number again,
 * and the documents of later days have higher numbers, as in SAP.
 */
export class Numbering {
  private readonly startOfDay: number;
  private readonly warehouse: number;
  private readonly part: { readonly first: number; readonly last: number };
  private readonly used = new Map<number, number>();

  constructor(day: number, warehouse: number, part: keyof typeof PARTS) {
    this.startOfDay = (day - FIRST_DAY) * PER_DAY;
    this.warehouse = warehouse;
    this.part = PARTS[part];
  }

  task(): string {
    return String(this.next(100_000_000));
  }

  order(): string {
    return String(this.next(200_000_000));
  }

  handlingUnit(): string {
    return String(this.next(800_000_000));
  }

  /** The number alone identifies a delivery, so two warehouses must not use the same one. */
  delivery(): string {
    return `${String(this.next(300_000_000))}${String(this.warehouse)}`;
  }

  private next(range: number): number {
    const number = this.used.get(range) ?? this.part.first;
    if (number > this.part.last) {
      throw new Error('The mock ran out of document numbers for one day');
    }
    this.used.set(range, number + 1);
    return range + this.startOfDay + number;
  }
}
