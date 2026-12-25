import type { Place, Product } from './catalog.ts';

export type TaskKind = 'putaway' | 'picking' | 'internal';

/** A task with its whole future. What has already happened depends on the time it is looked at. */
export interface Task {
  readonly number: string;
  readonly kind: TaskKind;
  readonly product: Product;
  readonly quantity: number;
  /** Less than planned was there. */
  readonly missing: number;
  readonly from: Place;
  readonly to: Place;
  readonly handlingUnit: string;
  readonly delivery: { readonly number: string; readonly item: string } | undefined;
  readonly isCanceled: boolean;
  /** When it is confirmed or canceled. */
  readonly finishedAt: number;
  /** What SAP then says about the last change. It can be earlier. */
  readonly changedAt: number;
}

export interface Order {
  readonly number: string;
  readonly area: string;
  readonly queue: string;
  readonly resource: string;
  readonly createdAt: number;
  /** `undefined` when it is canceled before anybody starts. */
  readonly startedAt: number | undefined;
  readonly latestStartAt: number | undefined;
  /** All of its tasks are canceled with it. */
  readonly isCanceled: boolean;
  readonly finishedAt: number;
  readonly changedAt: number;
  readonly tasks: readonly Task[];
}

export interface Pallet {
  readonly handlingUnit: string;
  readonly product: Product;
  readonly quantity: number;
  readonly receivedAt: number;
  readonly putaway: Task;
  readonly move: Task | undefined;
}

export interface Inbound {
  readonly number: string;
  readonly partner: string;
  readonly announcedAt: number;
  readonly plannedAt: number;
  readonly items: readonly {
    readonly number: string;
    readonly product: Product;
    readonly quantity: number;
    readonly receivedAt: number;
    readonly pallets: readonly Pallet[];
  }[];
}

export interface Pick {
  readonly pallet: Pallet;
  readonly task: Task;
}

export interface Outbound {
  readonly number: string;
  readonly partner: string;
  readonly createdAt: number;
  /** When the goods should be booked out: before the truck leaves. */
  readonly plannedIssueAt: number;
  readonly departureAt: number;
  readonly arrivalAt: number;
  readonly items: readonly {
    readonly number: string;
    readonly pick: Pick;
    readonly issuedAt: number;
  }[];
}

/** Everything that a day brings. It never changes, whenever it is generated. */
export interface Day {
  readonly inbound: readonly Inbound[];
  readonly outbound: readonly Outbound[];
  readonly orders: readonly Order[];
}
