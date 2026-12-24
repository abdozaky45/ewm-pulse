import type { Schemas } from '@ewm-pulse/contracts';

export const ENTITY_LABELS: Readonly<Record<Schemas['SyncEntity'], string>> = {
  warehouses: 'Warehouses',
  storageTypes: 'Storage types',
  storageBins: 'Storage bins',
  warehouseOrders: 'Warehouse orders',
  warehouseTasks: 'Warehouse tasks',
  physicalStock: 'Physical stock',
  deliveryOrders: 'Deliveries',
};

export const RUN_STATUS_LABELS: Readonly<Record<Schemas['SyncRunStatus'], string>> = {
  running: 'Running',
  succeeded: 'Succeeded',
  failed: 'Failed',
};

export const MODE_LABELS: Readonly<Record<Schemas['SyncMode'], string>> = {
  full: 'Full',
  delta: 'Changes',
};
