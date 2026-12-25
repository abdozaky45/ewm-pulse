import {
  fromInboundDelivery,
  fromOutboundDelivery,
  sapInboundDelivery,
  sapOutboundDelivery,
} from '../adapters/mappers/delivery-order.mapper';
import { sapPhysicalStock, toPhysicalStock } from '../adapters/mappers/physical-stock.mapper';
import { toOrderStatus, toProgress, toTaskStatus, toTaskType } from '../adapters/mappers/sap-codes';
import { numberOrNull, textOrNull } from '../adapters/mappers/sap-values';
import { sapStorageBin, toStorageBin } from '../adapters/mappers/storage-bin.mapper';
import { sapStorageType, toStorageType } from '../adapters/mappers/storage-type.mapper';
import { sapWarehouse, toWarehouse } from '../adapters/mappers/warehouse.mapper';
import { sapWarehouseOrder, toWarehouseOrder } from '../adapters/mappers/warehouse-order.mapper';
import { sapWarehouseTask, toWarehouseTask } from '../adapters/mappers/warehouse-task.mapper';
import inboundDelivery from './fixtures/inbound-delivery.json';
import outboundDelivery from './fixtures/outbound-delivery.json';
import physicalStock from './fixtures/physical-stock.json';
import storageBin from './fixtures/storage-bin.json';
import confirmedOrder from './fixtures/warehouse-order-confirmed.json';
import storageTypes from './fixtures/storage-types.json';
import openTask from './fixtures/warehouse-task-open.json';
import confirmedTasks from './fixtures/warehouse-tasks-confirmed.json';
import warehouses from './fixtures/warehouses.json';

describe('records as SAP sends them', () => {
  it('maps warehouses', () => {
    expect(warehouses.value.map((it) => toWarehouse(sapWarehouse.parse(it)))).toEqual([
      { warehouseCode: 'WH01' },
      { warehouseCode: 'WH02' },
      { warehouseCode: 'WH03' },
      { warehouseCode: 'WH04' },
    ]);
  });

  it('maps storage types', () => {
    expect(storageTypes.value.map((it) => toStorageType(sapStorageType.parse(it)))).toEqual([
      { warehouseCode: 'WH01', storageTypeCode: '0010' },
      { warehouseCode: 'WH01', storageTypeCode: '0020' },
    ]);
  });

  it('maps a storage bin that is blocked for a count and has no weight limit', () => {
    expect(toStorageBin(sapStorageBin.parse(storageBin))).toEqual({
      warehouseCode: 'WH01',
      binCode: '0020-03-07-2',
      storageTypeCode: '0020',
      storageSectionCode: null,
      isEmpty: false,
      isFull: false,
      isBlockedForPutaway: false,
      isBlockedForRemoval: false,
      isBlockedForInventory: true,
      weightUnit: 'KG',
      usedWeight: 412.5,
      maxWeight: null,
      lastMovementAt: null,
      changedAt: new Date('2026-03-11T13:05:30Z'),
    });
  });

  it('maps a confirmed warehouse order', () => {
    expect(toWarehouseOrder(sapWarehouseOrder.parse(confirmedOrder))).toEqual({
      warehouseCode: 'WH01',
      orderNumber: '7100000321',
      status: 'confirmed',
      activityAreaCode: 'AREA',
      queueCode: 'QUEUE-IN',
      resourceCode: null,
      createdAt: new Date('2026-03-10T07:00:00Z'),
      startedAt: new Date('2026-03-10T07:12:30Z'),
      confirmedAt: new Date('2026-03-10T07:31:45Z'),
      canceledAt: null,
      latestStartAt: null,
      changedAt: new Date('2026-03-10T07:31:46Z'),
    });
  });

  it('maps a confirmed putaway task of an inbound delivery', () => {
    expect(toWarehouseTask(sapWarehouseTask.parse(confirmedTasks.value[0]))).toEqual({
      warehouseCode: 'WH01',
      taskNumber: '7200000601',
      orderNumber: '7100000321',
      type: 'putaway',
      status: 'confirmed',
      productCode: 'PRODUCT-0042',
      batchCode: null,
      unit: 'PC',
      plannedQuantity: 240,
      actualQuantity: 236,
      differenceQuantity: 4,
      source: { storageTypeCode: '9010', binCode: 'RECEIVING' },
      destination: { storageTypeCode: '0010', binCode: '0010-02-06-3' },
      activityAreaCode: 'AREA',
      queueCode: 'QUEUE-IN',
      resourceCode: null,
      deliveryNumber: '7400000077',
      deliveryItemNumber: '20',
      createdAt: new Date('2026-03-10T07:00:00Z'),
      confirmedAt: new Date('2026-03-10T07:31:45Z'),
      canceledAt: null,
      changedAt: new Date('2026-03-10T07:31:46Z'),
    });
  });

  it('maps an open task that belongs to no delivery', () => {
    expect(toWarehouseTask(sapWarehouseTask.parse(openTask))).toMatchObject({
      taskNumber: '7200000655',
      type: 'internalMovement',
      status: 'open',
      plannedQuantity: 24,
      actualQuantity: 0,
      deliveryNumber: null,
      deliveryItemNumber: null,
      confirmedAt: null,
    });
  });

  it('takes the time of confirmation for the cancellation when work is canceled, as SAP means it', () => {
    const task = { ...confirmedTasks.value[0], WarehouseTaskStatus: 'A' };
    const order = { ...confirmedOrder, WarehouseOrderStatus: 'A' };

    const canceledAt = new Date('2026-03-10T07:31:45Z');
    const canceled = { status: 'canceled', confirmedAt: null, canceledAt };
    expect(toWarehouseTask(sapWarehouseTask.parse(task))).toMatchObject(canceled);
    expect(toWarehouseOrder(sapWarehouseOrder.parse(order))).toMatchObject(canceled);
  });

  it('maps physical stock', () => {
    expect(toPhysicalStock(sapPhysicalStock.parse(physicalStock.value[0]))).toEqual({
      warehouseCode: 'WH01',
      stockKey: '11111111-2222-4333-8444-555555555501:11111111-2222-4333-8444-555555555502',
      productCode: 'PRODUCT-0042',
      batchCode: null,
      stockTypeCode: 'F',
      quantity: 236,
      unit: 'PC',
      storageTypeCode: '9010',
      storageSectionCode: '0001',
      binCode: 'RECEIVING',
      handlingUnitCode: '7600000815',
      isBlockedForInventory: false,
      receivedAt: new Date('2026-03-10T06:48:00Z'),
      expiresOn: null,
    });
  });

  it('maps an outbound delivery, and takes the time of change from its item', () => {
    expect(fromOutboundDelivery(sapOutboundDelivery.parse(outboundDelivery))).toEqual({
      direction: 'outbound',
      warehouseCode: 'WH01',
      deliveryNumber: '7700000140',
      documentTypeCode: 'OUT',
      partnerCode: 'CUST-07',
      partnerName: 'Customer 07',
      plannedAt: new Date('2026-03-13T16:00:00Z'),
      plannedGoodsIssueAt: new Date('2026-03-13T11:00:00Z'),
      completionStatus: 'notStarted',
      changedAt: new Date('2026-03-13T09:45:10Z'),
      items: [
        {
          itemNumber: '20',
          productCode: 'PRODUCT-0042',
          batchCode: null,
          quantity: 36,
          unit: 'PC',
          handlingStatus: 'completed',
          postingStatus: 'notStarted',
          completionStatus: 'notStarted',
          postedAt: null,
        },
      ],
    });
  });

  it.each([
    ['the earliest that is still to come', ['9', '10'], ['1', '12'], ['2', '11'], '11'],
    ['the earliest of all when everything has left', ['9', '12'], ['9', '10'], ['0', '09'], '09'],
    ['nothing when SAP has no date', ['1', null], ['1', null], ['9', '08'], null],
  ] as const)('takes as the planned goods issue %s', (_, first, second, third, expected) => {
    const [item] = outboundDelivery._WhseOutbDeliveryOrderItem;
    const time = (hour: string | null) => hour && `2026-03-13T${hour}:00:00Z`;
    const items = [first, second, third].map(([GoodsIssueStatus, hour]) => ({
      ...item,
      GoodsIssueStatus,
      PlndGoodsIssueStartUTCDateTime: time(hour),
    }));

    const delivery = { ...outboundDelivery, _WhseOutbDeliveryOrderItem: items };
    const { plannedGoodsIssueAt } = fromOutboundDelivery(sapOutboundDelivery.parse(delivery));
    expect(plannedGoodsIssueAt).toEqual(expected && new Date(time(expected) ?? ''));
  });

  it('maps an inbound delivery', () => {
    expect(fromInboundDelivery(sapInboundDelivery.parse(inboundDelivery))).toEqual({
      direction: 'inbound',
      warehouseCode: 'WH01',
      deliveryNumber: '7400000077',
      documentTypeCode: 'INB',
      partnerCode: 'SUPP-05',
      partnerName: 'Supplier 05',
      plannedAt: new Date('2026-03-10T06:00:00Z'),
      plannedGoodsIssueAt: null,
      completionStatus: 'completed',
      changedAt: new Date('2026-03-10T07:31:46Z'),
      items: [
        {
          itemNumber: '20',
          productCode: 'PRODUCT-0042',
          batchCode: null,
          quantity: 240,
          unit: 'PC',
          handlingStatus: 'completed',
          postingStatus: 'completed',
          completionStatus: 'completed',
          postedAt: null,
        },
      ],
    });
  });
});

it('refuses a delivery of which SAP sent only some items', () => {
  const partial = { ...inboundDelivery, '_WhseInbDeliveryItem@odata.nextLink': 'x?$skiptoken=1' };

  expect(sapInboundDelivery.safeParse(partial).success).toBe(false);
});

it('knows the codes, and calls every other code unknown', () => {
  expect(['', 'C', 'A', 'B', 'X', 'constructor'].map(toTaskStatus)).toEqual([
    'open',
    'confirmed',
    'canceled',
    'waiting',
    'unknown',
    'unknown',
  ]);
  expect(['', 'D', 'C', 'A', 'B'].map(toOrderStatus)).toEqual([
    'open',
    'inProcess',
    'confirmed',
    'canceled',
    'unknown',
  ]);
  expect(['1', '2', '3', '4', '7', '5'].map(toTaskType)).toEqual([
    'putaway',
    'picking',
    'internalMovement',
    'physicalInventory',
    'postingChange',
    'unknown',
  ]);
  expect(['0', '1', '2', '9', '-', ''].map(toProgress)).toEqual([
    'notRelevant',
    'notStarted',
    'partial',
    'completed',
    'unknown',
    'unknown',
  ]);
});

it('treats a zero as empty only where SAP means a number', () => {
  expect(['', '0', '0000000000', '10'].map(numberOrNull)).toEqual([null, null, null, '10']);
  expect(['', '0'].map(textOrNull)).toEqual([null, '0']);
});
