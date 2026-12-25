import { Injectable } from '@nestjs/common';

import { DatabaseContext } from '../../shared/database/database-context';
import type { AgeLimits } from '../domain/age-groups';
import type { DeliveryCount, OpenDeliveryStatus } from '../domain/open-deliveries';
import { DeliveryFigures } from '../ports/delivery-figures.port';
import { labelOf, valuesByLabel } from './enum-labels';

const SECONDS_PER_DAY = 86_400;

const OPEN: readonly OpenDeliveryStatus[] = ['notStarted', 'partial', 'unknown'];
const OPEN_LABELS = OPEN.map(labelOf);
const STATUSES = valuesByLabel(OPEN);

interface Row {
  readonly direction: DeliveryCount['direction'];
  readonly status: string;
  readonly hasDate: boolean;
  /** `null` when it is not overdue. */
  readonly overdueGroup: number | null;
  readonly count: number;
}

@Injectable()
export class PrismaDeliveryFigures extends DeliveryFigures {
  constructor(private readonly database: DatabaseContext) {
    super();
  }

  async countOpenDeliveries(
    warehouseCodes: readonly string[],
    now: Date,
    limits: AgeLimits,
  ): Promise<DeliveryCount[]> {
    const seconds = limits.map((days) => days * SECONDS_PER_DAY);
    const rows = await this.database.client.$queryRaw<Row[]>`
      SELECT
        direction::text,
        completion_status::text AS status,
        due_at IS NOT NULL AS "hasDate",
        CASE WHEN due_at < ${now} THEN width_bucket(
          extract(epoch FROM ${now}::timestamptz - due_at), ${seconds}::numeric[]
        ) END AS "overdueGroup",
        count(*)::int AS count
      FROM delivery_orders
      CROSS JOIN LATERAL (
        -- What the warehouse is responsible for. The arrival at the customer is not.
        SELECT CASE direction WHEN 'outbound' THEN planned_goods_issue_at ELSE planned_at END AS due_at
      ) AS plan
      WHERE warehouse_code = ANY(${warehouseCodes})
        AND completion_status = ANY(${OPEN_LABELS}::progress_status[])
        AND deleted_at IS NULL
      GROUP BY 1, 2, 3, 4`;

    return rows.map(({ direction, status, hasDate, overdueGroup, count }) => ({
      direction,
      status: STATUSES.get(status) ?? 'unknown',
      planned: hasDate ? (overdueGroup ?? 'notDue') : 'withoutDate',
      count,
    }));
  }
}
