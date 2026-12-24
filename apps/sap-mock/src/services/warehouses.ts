import type { EntitySet, Row, Service } from '../odata/entity.ts';
import type { Bin } from '../simulation/bins.ts';
import { STORAGE_TYPES } from '../simulation/catalog.ts';
import type { Snapshot } from '../simulation/simulation.ts';
import type { Stock } from '../simulation/stock.ts';
import { dateTime, NO_TEXT } from './values.ts';

type SnapshotsAt = (now: Date) => readonly Snapshot[];

export function warehouseService(snapshotsAt: SnapshotsAt): Service {
  const warehouses: EntitySet = {
    name: 'Warehouse',
    key: ['EWMWarehouse'],
    fields: { EWMWarehouse: 'string' },
    rows: (now) => snapshotsAt(now).map(({ warehouse }) => ({ EWMWarehouse: warehouse.code })),
  };
  const storageTypes: EntitySet = {
    name: 'WarehouseStorageType',
    key: ['EWMWarehouse', 'EWMStorageType'],
    fields: { EWMWarehouse: 'string', EWMStorageType: 'string' },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse }) =>
        Object.values(STORAGE_TYPES).map((type) => ({
          EWMWarehouse: warehouse.code,
          EWMStorageType: type,
        })),
      ),
  };
  return {
    path: 'api_warehouse_2/srvd_a2x/sap/warehouse/0001',
    entitySets: [warehouses, storageTypes],
  };
}

const MAX_KILOGRAMS = 4000;

export function storageBinService(snapshotsAt: SnapshotsAt): Service {
  const bins: EntitySet = {
    name: 'WarehouseStorageBin',
    key: ['EWMWarehouse', 'EWMStorageBin'],
    fields: {
      EWMWarehouse: 'string',
      EWMStorageBin: 'string',
      EWMStorageType: 'string',
      EWMStorageSection: 'string',
      EWMStorageBinIsEmpty: 'boolean',
      EWMStorageBinIsFull: 'boolean',
      EWMStorBinIsBlockedForRemoval: 'boolean',
      EWMStorBinIsBlockedForPutaway: 'boolean',
      EWMStorBinIsBlockedDueToPInv: 'boolean',
      WeightUnit: 'string',
      EWMStorageBinMaximumWeight: 'number',
      EWMStorageBinUsedWeight: 'number',
      EWMStorageBinLastChgDateTime: 'dateTime',
      EWMStorageBinLastMvtDateTime: 'dateTime',
    },
    rows: (now) =>
      snapshotsAt(now).flatMap(({ warehouse, bins, stock }) => {
        const contents = Map.groupBy(stock, ({ place }) => place.bin);
        return bins.map((bin) => toBin(warehouse.code, bin, contents.get(bin.place.bin) ?? []));
      }),
  };
  return {
    path: 'api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001',
    entitySets: [bins],
  };
}

function toBin(warehouse: string, bin: Bin, content: readonly Stock[]): Row {
  const { storageType, section, bin: code } = bin.place;
  const isArea = section === NO_TEXT;

  return {
    EWMWarehouse: warehouse,
    EWMStorageBin: code,
    EWMStorageType: storageType,
    EWMStorageSection: section,
    EWMStorageBinIsEmpty: content.length === 0,
    // A pallet leaves no room for another one.
    EWMStorageBinIsFull: storageType === STORAGE_TYPES.rack && content.length > 0,
    EWMStorBinIsBlockedForRemoval: false,
    EWMStorBinIsBlockedForPutaway: bin.isBlockedForPutaway,
    EWMStorBinIsBlockedDueToPInv: bin.isBeingCounted,
    WeightUnit: 'KG',
    EWMStorageBinMaximumWeight: isArea ? 0 : MAX_KILOGRAMS,
    EWMStorageBinUsedWeight: content.reduce(
      (sum, { quantity, product }) => sum + quantity * product.kilograms,
      0,
    ),
    EWMStorageBinLastChgDateTime: dateTime(bin.changedAt),
    EWMStorageBinLastMvtDateTime:
      bin.lastMovementAt === undefined ? null : dateTime(bin.lastMovementAt),
  };
}
