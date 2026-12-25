import { Injectable } from '@nestjs/common';

import { OVERDUE_LIMITS } from '../domain/age-groups';
import { type OpenDeliveries, openDeliveriesOf } from '../domain/open-deliveries';
import { DeliveryFigures } from '../ports/delivery-figures.port';
import { type KpiAnswer, KpiAnswers, type KpiQuery } from './kpi-answers';

export interface Deliveries {
  readonly inbound: OpenDeliveries;
  readonly outbound: OpenDeliveries;
}

/** What still has to come in or go out, and what is late? */
@Injectable()
export class GetDeliveriesUseCase {
  constructor(
    private readonly answers: KpiAnswers,
    private readonly deliveries: DeliveryFigures,
  ) {}

  execute(query: KpiQuery): Promise<KpiAnswer<Deliveries>> {
    return this.answers.answer(
      { name: 'deliveries', entities: ['deliveryOrders'] },
      query,
      async ({ warehouseCodes, now }) => {
        const counts = await this.deliveries.countOpenDeliveries(
          warehouseCodes,
          now,
          OVERDUE_LIMITS,
        );
        return {
          inbound: openDeliveriesOf('inbound', counts),
          outbound: openDeliveriesOf('outbound', counts),
        };
      },
    );
  }
}
