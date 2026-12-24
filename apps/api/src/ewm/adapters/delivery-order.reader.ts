import { z } from 'zod';

import type { DeliveryDirection, DeliveryOrder } from '../domain/delivery-order';
import type { DeliveryQuery } from '../ports/sap-ewm.port';
import {
  fromInboundDelivery,
  fromOutboundDelivery,
  sapInboundDelivery,
  sapInboundHead,
  sapInboundItem,
  sapOutboundDelivery,
  sapOutboundHead,
  sapOutboundItem,
} from './mappers/delivery-order.mapper';
import type { ODataClient } from './odata/odata-client';
import { and, eq, type Filter, or, since } from './odata/odata-query';
import { SAP_RESOURCES } from './sap-resources';

/** Keeps the address of a request well below the 8,000 characters that servers usually accept. */
const DELIVERIES_PER_REQUEST = 25;
const CHANGED_AT = 'EWMDelivLastChangeUTCDateTime';

/** What differs between the two APIs. */
interface DeliveryApi {
  readonly heads: string;
  readonly items: string;
  /** The field with the number of the delivery, on headers and items. */
  readonly number: string;
  readonly itemNumber: string;
  readonly navigation: string;
  readonly headFields: readonly string[];
  readonly itemFields: readonly string[];
  readonly delivery: z.ZodType<DeliveryOrder>;
}

const APIS: Readonly<Record<DeliveryDirection, DeliveryApi>> = {
  inbound: {
    heads: SAP_RESOURCES.inboundHeads,
    items: SAP_RESOURCES.inboundItems,
    number: 'EWMInboundDelivery',
    itemNumber: 'EWMInboundDeliveryItem',
    navigation: '_WhseInbDeliveryItem',
    headFields: Object.keys(sapInboundHead.shape),
    itemFields: Object.keys(sapInboundItem.shape),
    delivery: sapInboundDelivery.transform(fromInboundDelivery),
  },
  outbound: {
    heads: SAP_RESOURCES.outboundHeads,
    items: SAP_RESOURCES.outboundItems,
    number: 'EWMOutboundDeliveryOrder',
    itemNumber: 'EWMOutboundDeliveryOrderItem',
    navigation: '_WhseOutbDeliveryOrderItem',
    headFields: Object.keys(sapOutboundHead.shape),
    itemFields: Object.keys(sapOutboundItem.shape),
    delivery: sapOutboundDelivery.transform(fromOutboundDelivery),
  },
};

/**
 * Reads deliveries with their items. A header keeps its time of change when only an item changes, so
 * reading the changes takes two steps: the headers that changed, then the deliveries of changed items.
 */
export async function* readDeliveryOrders(
  client: ODataClient,
  { direction, warehouseCode, changedSince }: DeliveryQuery,
): AsyncGenerator<readonly DeliveryOrder[], void, undefined> {
  const api = APIS[direction];
  const inWarehouse = eq('EWMWarehouse', warehouseCode);
  const isChanged = changedSince && since(CHANGED_AT, changedSince);
  const alreadyRead = new Set<string>();

  for await (const page of readDeliveries(client, api, and(inWarehouse, isChanged))) {
    for (const { deliveryNumber } of page) {
      alreadyRead.add(deliveryNumber);
    }
    yield page;
  }
  if (!isChanged) {
    return;
  }

  const items = client.pages(
    api.items,
    {
      filter: and(inWarehouse, isChanged),
      select: [api.number],
      orderBy: [api.number, api.itemNumber],
    },
    z.record(z.string(), z.unknown()).transform((item) => String(item[api.number])),
  );
  for await (const page of items) {
    const missing = [...new Set(page)].filter((number) => !alreadyRead.has(number));

    for (let start = 0; start < missing.length; start += DELIVERIES_PER_REQUEST) {
      const numbers = missing.slice(start, start + DELIVERIES_PER_REQUEST);
      yield* readDeliveries(client, api, or(...numbers.map((number) => eq(api.number, number))));
      for (const number of numbers) {
        alreadyRead.add(number);
      }
    }
  }
}

function readDeliveries(
  client: ODataClient,
  api: DeliveryApi,
  filter: Filter,
): AsyncGenerator<readonly DeliveryOrder[], void, undefined> {
  return client.pages(
    api.heads,
    {
      filter,
      select: api.headFields,
      expand: { name: api.navigation, select: api.itemFields },
      orderBy: [api.number],
    },
    api.delivery,
  );
}
