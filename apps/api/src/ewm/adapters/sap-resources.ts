/**
 * The entity sets we read, below the address of the SAP system. `docs/sap/ewm-primer.md` says which API
 * on the SAP Business Accelerator Hub each one belongs to.
 */
const service = (path: string) => `sap/opu/odata4/sap/${path}/0001`;

const warehouse = service('api_warehouse_2/srvd_a2x/sap/warehouse');
const inboundDelivery = service('api_whse_inb_delivery_2/srvd_a2x/sap/warehouseinbounddelivery');
const outboundDelivery = service('api_warehouse_odo_2/srvd_a2x/sap/warehouseoutbdeliveryorder');
const orderAndTask = service('api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder');

export const SAP_RESOURCES = {
  warehouses: `${warehouse}/Warehouse`,
  storageTypes: `${warehouse}/WarehouseStorageType`,
  storageBins: `${service('api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin')}/WarehouseStorageBin`,
  warehouseOrders: `${orderAndTask}/WarehouseOrder`,
  warehouseTasks: `${orderAndTask}/WarehouseTask`,
  physicalStock: `${service('api_whse_physstockprod/srvd_a2x/sap/whsephysicalstockproducts')}/WarehousePhysicalStockProducts`,
  inboundHeads: `${inboundDelivery}/WhseInboundDeliveryHead`,
  inboundItems: `${inboundDelivery}/WhseInboundDeliveryItem`,
  outboundHeads: `${outboundDelivery}/WhseOutboundDeliveryOrderHead`,
  outboundItems: `${outboundDelivery}/WhseOutboundDeliveryOrderItem`,
} as const;
