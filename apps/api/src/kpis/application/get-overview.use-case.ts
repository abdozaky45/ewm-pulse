import { Injectable } from '@nestjs/common';

import { startOfDay, localTimeOf } from '../../shared/time/local-time';
import { OVERDUE_LIMITS } from '../domain/age-groups';
import { type Utilization, utilizationOf } from '../domain/bin-utilization';
import { type OpenDeliveries, openDeliveriesOf } from '../domain/open-deliveries';
import { changePercent, percentOf } from '../domain/percentages';
import { type TaskTotals, totalsOf } from '../domain/tasks-by-type';
import type { TimeRange } from '../domain/time-range';
import { DeliveryFigures } from '../ports/delivery-figures.port';
import { StorageFigures } from '../ports/storage-figures.port';
import { type FinishedTasks, type OpenOrders, TaskFigures } from '../ports/task-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery, type KpiScope } from './kpi-answers';

const DAY_MS = 24 * 60 * 60_000;

export interface ThroughputComparison {
  readonly last24Hours: number;
  readonly previous24Hours: number;
  /** `null` when nothing was done in the previous 24 hours. */
  readonly changePercent: number | null;
}

export interface CanceledTasks extends FinishedTasks {
  /** `null` when no task was finished. */
  readonly percent: number | null;
}

export type OpenDeliveriesSummary = Pick<OpenDeliveries, 'open' | 'overdue'>;

export interface Overview {
  readonly range: TimeRange;
  readonly openTasks: TaskTotals;
  readonly tasksConfirmedToday: number;
  readonly throughput: ThroughputComparison;
  readonly openWarehouseOrders: OpenOrders & { readonly total: number };
  readonly binUtilization: Utilization;
  readonly openDeliveries: {
    readonly inbound: OpenDeliveriesSummary;
    readonly outbound: OpenDeliveriesSummary;
  };
  readonly canceledTasks: CanceledTasks;
}

/** How is the warehouse doing right now? */
@Injectable()
export class GetOverviewUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly tasks: TaskFigures,
    private readonly storage: StorageFigures,
    private readonly deliveries: DeliveryFigures,
  ) {}

  execute(query: KpiQuery): Promise<KpiAnswer<Overview>> {
    return this.answers.answer(
      {
        name: 'overview',
        entities: [
          'warehouseTasks',
          'warehouseOrders',
          'storageBins',
          'physicalStock',
          'deliveryOrders',
        ],
      },
      query,
      (scope) => this.calculate(scope),
    );
  }

  private async calculate({ warehouseCodes, range, now }: KpiScope): Promise<Overview> {
    const midnight = startOfDay(localTimeOf(now, range.timeZone).date, range.timeZone);
    const dayAgo = new Date(now.getTime() - DAY_MS);
    const twoDaysAgo = new Date(now.getTime() - 2 * DAY_MS);

    const [openTasks, orders, today, lastDay, dayBefore, inRange, bins, deliveries] =
      await Promise.all([
        this.tasks.countOpenTasks(warehouseCodes),
        this.tasks.countOpenOrders(warehouseCodes),
        this.tasks.countFinishedTasks(warehouseCodes, { from: midnight, to: now }),
        this.tasks.countFinishedTasks(warehouseCodes, { from: dayAgo, to: now }),
        this.tasks.countFinishedTasks(warehouseCodes, { from: twoDaysAgo, to: dayAgo }),
        this.tasks.countFinishedTasks(warehouseCodes, range),
        this.storage.countBins(warehouseCodes),
        this.deliveries.countOpenDeliveries(warehouseCodes, now, OVERDUE_LIMITS),
      ]);

    return {
      range,
      openTasks: totalsOf(openTasks),
      tasksConfirmedToday: today.confirmed,
      throughput: {
        last24Hours: lastDay.confirmed,
        previous24Hours: dayBefore.confirmed,
        changePercent: changePercent(lastDay.confirmed, dayBefore.confirmed),
      },
      openWarehouseOrders: { ...orders, total: orders.open + orders.inProcess + orders.unknown },
      binUtilization: utilizationOf(bins),
      openDeliveries: {
        inbound: summaryOf(openDeliveriesOf('inbound', deliveries)),
        outbound: summaryOf(openDeliveriesOf('outbound', deliveries)),
      },
      canceledTasks: {
        ...inRange,
        percent: percentOf(inRange.canceled, inRange.canceled + inRange.confirmed),
      },
    };
  }
}

function summaryOf({ open, overdue }: OpenDeliveries): OpenDeliveriesSummary {
  return { open, overdue };
}
