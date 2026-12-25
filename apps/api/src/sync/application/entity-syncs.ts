import { Injectable } from '@nestjs/common';

import { SapEwmPort } from '../../ewm';
import { AppConfig } from '../../shared/config/app-config';
import { afterAtMost, onSchedule } from '../domain/full-sync-rule';
import type { SyncEntity } from '../domain/sync-run';
import { RecordStores } from '../ports/record-stores.port';
import { type EntitySync, perWarehouse, transferPages } from './entity-sync';
import { condenseStockHistory } from './stock-history';

/**
 * How each entity is synced. `docs/sap/sync-strategy.md` explains the choices. To sync something new, add it
 * to `SYNC_ENTITIES`; TypeScript then names the other places.
 */
@Injectable()
export class EntitySyncs {
  private readonly byEntity: Readonly<Record<SyncEntity, EntitySync>>;

  constructor(sap: SapEwmPort, stores: RecordStores, config: AppConfig) {
    const { sync } = config;
    // SAP doesn't list what it has deleted. Only reading everything shows that.
    const toNoticeDeletions = onSchedule(sync.fullSyncSchedule);

    this.byEntity = {
      warehouses: {
        hasChanges: false,
        transfer: (_, seenAt) => transferPages(sap.listWarehouses(), stores.warehouses, seenAt),
        removeUnseen: (_, seenAt) => stores.warehouses.removeUnseen(null, seenAt),
      },
      storageTypes: perWarehouse({
        store: stores.storageTypes,
        read: (query) => sap.listStorageTypes(query),
      }),
      storageBins: perWarehouse({
        store: stores.storageBins,
        read: (query) => sap.listStorageBins(query),
        changesOf: ({ changedAt }) => [changedAt],
        // A bin doesn't change for SAP when only its stock does.
        needsFullSync: afterAtMost(sync.storageBinsFullEveryMs),
      }),
      warehouseOrders: perWarehouse({
        store: stores.warehouseOrders,
        read: (query) => sap.listWarehouseOrders(query),
        changesOf: ({ changedAt, confirmedAt, canceledAt }) => [changedAt, confirmedAt, canceledAt],
        needsFullSync: toNoticeDeletions,
      }),
      warehouseTasks: perWarehouse({
        store: stores.warehouseTasks,
        read: (query) => sap.listWarehouseTasks(query),
        changesOf: ({ changedAt, confirmedAt, canceledAt }) => [changedAt, confirmedAt, canceledAt],
        needsFullSync: toNoticeDeletions,
      }),
      physicalStock: perWarehouse({
        store: stores.physicalStock,
        read: (query) => sap.listPhysicalStock(query),
        complete: (code, seenAt) => stores.physicalStock.takeSnapshot(code, seenAt),
        cleanUp: (warehouseCode, now) =>
          condenseStockHistory(stores.physicalStock, { warehouseCode, now }, config),
      }),
      deliveryOrders: perWarehouse({
        store: stores.deliveryOrders,
        async *read(query) {
          yield* sap.listDeliveryOrders({ ...query, direction: 'inbound' });
          yield* sap.listDeliveryOrders({ ...query, direction: 'outbound' });
        },
        changesOf: ({ changedAt }) => [changedAt],
        needsFullSync: toNoticeDeletions,
      }),
    };
  }

  of(entity: SyncEntity): EntitySync {
    return this.byEntity[entity];
  }
}
