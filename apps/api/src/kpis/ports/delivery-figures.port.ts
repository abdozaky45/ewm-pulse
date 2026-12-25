import type { AgeLimits } from '../domain/age-groups';
import type { DeliveryCount } from '../domain/open-deliveries';

/** What the deliveries of some warehouses add up to. */
export abstract class DeliveryFigures {
  /** @param limits in days. */
  abstract countOpenDeliveries(
    warehouseCodes: readonly string[],
    now: Date,
    limits: AgeLimits,
  ): Promise<DeliveryCount[]>;
}
