import type { Service } from '../odata/entity.ts';
import type { Simulation, Snapshot } from '../simulation/simulation.ts';
import { inboundDeliveryService, outboundDeliveryService } from './deliveries.ts';
import { orderAndTaskService } from './orders-and-tasks.ts';
import { physicalStockService } from './physical-stock.ts';
import { storageBinService, warehouseService } from './warehouses.ts';

/** Add a new service here. */
export function createServices(simulation: Simulation): Service[] {
  // A request can need several entity sets at the same time.
  let latest: { time: number; snapshots: Snapshot[] } | undefined;
  const snapshotsAt = (now: Date) => {
    const time = now.getTime();
    latest = latest?.time === time ? latest : { time, snapshots: simulation.at(time) };
    return latest.snapshots;
  };
  return [
    warehouseService(snapshotsAt),
    storageBinService(snapshotsAt),
    orderAndTaskService(snapshotsAt),
    physicalStockService(snapshotsAt),
    outboundDeliveryService(snapshotsAt),
    inboundDeliveryService(snapshotsAt),
  ];
}
