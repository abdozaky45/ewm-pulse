import type { DeliveryDirection, ProgressStatus } from '../../ewm';
import { ageGroupsOf, OVERDUE_LIMITS } from './age-groups';

/** Neither completed nor irrelevant. */
export type OpenDeliveryStatus = Exclude<ProgressStatus, 'completed' | 'notRelevant'>;

/** Open deliveries that have all of this in common. */
export interface DeliveryCount {
  readonly direction: DeliveryDirection;
  readonly status: OpenDeliveryStatus;
  /** For overdue deliveries, the position in the list of groups by days overdue. */
  readonly planned: 'withoutDate' | 'notDue' | number;
  readonly count: number;
}

export interface OverdueGroup {
  readonly fromDays: number;
  /** Not part of it. `null` for the last group, which has no end. */
  readonly toDays: number | null;
  readonly count: number;
}

export interface OpenDeliveries {
  readonly open: number;
  readonly byStatus: Readonly<Record<OpenDeliveryStatus, number>>;
  readonly withoutDate: number;
  readonly notDue: number;
  readonly overdue: number;
  readonly overdueByDays: readonly OverdueGroup[];
}

export function openDeliveriesOf(
  direction: DeliveryDirection,
  counts: readonly DeliveryCount[],
): OpenDeliveries {
  const sum = (matches: (count: DeliveryCount) => boolean) =>
    counts
      .filter((it) => it.direction === direction && matches(it))
      .reduce((total, { count }) => total + count, 0);

  return {
    open: sum(() => true),
    byStatus: {
      notStarted: sum(({ status }) => status === 'notStarted'),
      partial: sum(({ status }) => status === 'partial'),
      unknown: sum(({ status }) => status === 'unknown'),
    },
    withoutDate: sum(({ planned }) => planned === 'withoutDate'),
    notDue: sum(({ planned }) => planned === 'notDue'),
    overdue: sum(({ planned }) => typeof planned === 'number'),
    overdueByDays: ageGroupsOf(OVERDUE_LIMITS).map(({ from, to }, index) => ({
      fromDays: from,
      toDays: to,
      count: sum(({ planned }) => planned === index),
    })),
  };
}
