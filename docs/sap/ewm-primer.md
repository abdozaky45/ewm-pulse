# SAP EWM primer

What you need to know about SAP Extended Warehouse Management (EWM) to work on this project: the
concepts, the APIs we read, and how sure we are of each fact.

ewm-pulse is not affiliated with SAP SE. The descriptions here are our own. Names of services, entities
and fields are SAP's, because the API only answers to those.

## How a warehouse is built

```
warehouse            WH01
└── storage type     0010      an area with one way of storing: high rack, floor, picking shelves
    └── section      0001      an optional part of it, for example for fast-moving products
        └── storage bin   0010-02-06-3   the smallest place with an address
            └── stock     240 pieces of a product, perhaps on a pallet
```

- **Storage types** also exist for places goods only pass through, such as the goods receipt and goods
  issue areas.
- **A bin** has limits (weight, volume, capacity) and can be blocked for putaway, for removal, or by a
  physical inventory count. A maximum of `0` means that nobody maintained it.
- **Stock** is a quantity of one product in one bin. It has a stock type, such as unrestricted or
  blocked, and optionally a batch and an expiry date.
- **A handling unit** is a pallet, box or container with stock in it. It has its own number, and moves as
  one.

## How work gets done

- **A warehouse task** is one movement: this product, this quantity, from this bin to that bin.
- **A warehouse order** is a group of tasks that one worker does in one go. Tasks always belong to an
  order.
- **A resource** is who or what does the work: a person, a forklift, a robot. It takes orders from a
  **queue**.
- **Confirming** a task means that the movement happened. Only then does the stock change. If less was
  moved than planned, the task records the difference.

| Kind of movement   | From → to                                | Category |
| ------------------ | ---------------------------------------- | -------- |
| Putaway            | goods receipt area → storage bin         | `1`      |
| Picking            | storage bin → staging or goods issue     | `2`      |
| Internal movement  | bin → bin, for example to refill a shelf | `3`      |
| Physical inventory | none: a count                            | `4`      |
| Posting change     | none: the stock type changes             | `7`      |

## Deliveries

```
inbound delivery    goods receipt ──► putaway tasks ──► completed
outbound delivery   picking tasks ──► goods issue   ──► completed
order
```

A delivery document has a header (partner, dates) and items (product, quantity, statuses). Each item
tracks its own progress. "Goods receipt" and "goods issue" are the moments the goods officially enter
or leave the warehouse.

## The APIs we read

All of them are **OData V4** services of SAP S/4HANA, so we need no OData V2 code. SAP documents them for
the cloud and for on-premise systems.

| What we read             | API on the Business Accelerator Hub | Service path, after `/sap/opu/odata4/sap/`                           | Entity sets                                                      | Key                                                  |
| ------------------------ | ----------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------- |
| Warehouses               | `WAREHOUSE_0001`                    | `api_warehouse_2/srvd_a2x/sap/warehouse/0001`                        | `Warehouse`, `WarehouseStorageType`                              | `EWMWarehouse` (+ `EWMStorageType`)                  |
| Storage bins             | `WAREHOUSESTORAGEBIN_0001`          | `api_whse_storage_bin_2/srvd_a2x/sap/warehousestoragebin/0001`       | `WarehouseStorageBin`                                            | `EWMWarehouse`, `EWMStorageBin`                      |
| Warehouse orders         | `WAREHOUSEORDER_0001`               | `api_warehouse_order_task_2/srvd_a2x/sap/warehouseorder/0001`        | `WarehouseOrder`                                                 | `EWMWarehouse`, `WarehouseOrder`                     |
| Warehouse tasks          | `WAREHOUSEORDER_0001`               | the same                                                             | `WarehouseTask`                                                  | `EWMWarehouse`, `WarehouseTask`, `WarehouseTaskItem` |
| Physical stock           | `CE_WHSEPHYSICALSTOCKPRODUCTS_0001` | `api_whse_physstockprod/srvd_a2x/sap/whsephysicalstockproducts/0001` | `WarehousePhysicalStockProducts`                                 | `ParentHandlingUnitUUID`, `StockItemUUID`            |
| Outbound delivery orders | `WAREHOUSEOUTBDELIVERYORDER_0001`   | `api_warehouse_odo_2/srvd_a2x/sap/warehouseoutbdeliveryorder/0001`   | `WhseOutboundDeliveryOrderHead`, `WhseOutboundDeliveryOrderItem` | `EWMOutboundDeliveryOrder` (+ `…Item`)               |
| Inbound deliveries       | `WAREHOUSEINBOUNDDELIVERY_0001`     | `api_whse_inb_delivery_2/srvd_a2x/sap/warehouseinbounddelivery/0001` | `WhseInboundDeliveryHead`, `WhseInboundDeliveryItem`             | `EWMInboundDelivery` (+ `…Item`)                     |

Headers and items are linked by `_WhseOutbDeliveryOrderItem` and `_WhseInbDeliveryItem`, which can be
expanded.

| What we read     | Fields we need, besides the key                                                                                                                    | Field for "changed since"                                           | Sandbox    |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------- |
| Warehouses       | none; the API has no name for a warehouse                                                                                                          | none                                                                | unverified |
| Storage bins     | storage type and section, empty, full, the three blocks, weight, last movement                                                                     | `EWMStorageBinLastChgDateTime`; see [below](#not-verified)          | unverified |
| Warehouse orders | status, queue, activity area, resource, created, started, confirmed, latest start                                                                  | `WhseOrderLastChgUTCDateTime`                                       | unverified |
| Warehouse tasks  | status, process category, order, product, batch, planned, actual and difference quantity, both bins, queue, resource, delivery, created, confirmed | `WhseTaskLastChgUTCDateTime`                                        | unverified |
| Physical stock   | warehouse, product, batch, stock type, quantity, bin, handling unit, goods receipt, expiry                                                         | none                                                                | unverified |
| Deliveries       | warehouse, type, partner, planned time; per item: product, quantity, three statuses, planned and actual goods issue                                | `EWMDelivLastChangeUTCDateTime`, on the header **and** on each item | unverified |

SAP Help shows `$filter` with `eq` and `and` for tasks, stock and deliveries, and `$expand` for orders,
tasks and deliveries. For outbound deliveries it recommends `$select`. Its pages for warehouses and bins
show no query options. What else we rely on is [not verified](#not-verified).

There are more EWM APIs that we don't use: resources, available stock, fixed bin assignments and
physical inventory.

## Codes

| Field                                                                                          | Values                                                                            |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `WarehouseTaskStatus`                                                                          | empty = open, `C` = confirmed; **assumed:** `A` = canceled, `B` = waiting         |
| `WarehouseOrderStatus`                                                                         | empty = open, `D` = in process, `C` = confirmed; **assumed:** `A` = canceled      |
| `WarehouseProcessCategory`                                                                     | the table [above](#how-work-gets-done)                                            |
| `GoodsReceiptStatus`, `GoodsIssueStatus`, `PutawayStatus`, `PickingStatus`, `CompletionStatus` | `1` = not started, `2` = partially completed, `9` = completed; `0` = not relevant |

That waiting and canceled tasks exist is certain, because SAP documents both. Only their letters are
assumed. Orders can also be locked, but we don't know the letter. Any code we don't know becomes
`unknown` in our types and never fails a sync.

## Traps

- **A task changes its key when it is confirmed.** In every SAP example, open tasks have
  `WarehouseTaskItem` `0` and confirmed ones `1`. To recognise a task again, use the warehouse and the
  task number, not the full key.
- **A delivery header doesn't know that its items changed.** In SAP's own examples, the items were
  changed weeks after the date on the header. To find changed deliveries, look at both.
- **"Nothing" is not `null`.** References that are not set arrive as an empty string or as `"0"`. Only
  dates use `null`.
- **Header statuses are newer than the API.** Current documentation shows picking and goods issue
  statuses on the header of a delivery, but the 2302 release has them only on the items. We use the
  items.
- **Names of people.** Orders and tasks contain user names. We don't read them, because no KPI needs
  them.

## The sandbox

The Business Accelerator Hub offers a sandbox with SAP's test data.

- **Address:** `https://sandbox.api.sap.com/s4hanacloud`, followed by the service path.
- **Sign-in:** the header `APIKey` with your personal key. The README explains
  [how to get one](../../README.md#use-the-sap-sandbox).
- Without a key, or with a wrong one, it answers 401 with a gateway error in its own format:
  `{"fault":{"faultstring":"Invalid ApiKey","detail":{"errorcode":"…"}}}`.

## How sure we are

### Verified

| Fact                                                               | Source                                                                                     |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| API names, service paths, entity sets, keys, field names and types | SAP Cloud SDK for Java 4.32.0, which SAP generated from the `$metadata` of release 2302    |
| Request and response format, values in samples                     | SAP Help for S/4HANA Cloud Public Edition 2608, listed [below](#sources)                   |
| Empty and `C` for tasks and orders, categories `1`, `2`, `3`       | the same samples                                                                           |
| `D` for orders in process                                          | SAP's open-source project `ewm-cloud-robotics`, now archived                               |
| Categories `4` and `7`                                             | SAP Best Practices, "Define Activities"                                                    |
| Delivery statuses `1`, `2`, `9`, and `0`                           | SAP Help, "WIP Inbound Delivery Status Out" and "Extended Warehouse Clerk"                 |
| Sandbox address, `APIKey` header and the 401 format                | SAP Help for the Business Accelerator Hub, and requests to the sandbox without a valid key |

### Not verified

The Hub shows `$metadata` and the sandbox only to people who are signed in, and this was written
without an account.

- **Whether the sandbox serves each API.** Without a key it answers 401 for any path, even one that
  doesn't exist. `pnpm test:sandbox` finds out as soon as you have a key.
- **The letters for canceled and waiting tasks and canceled orders.** They are marked as assumed above.
- **`ge` on the "changed since" fields, `$orderby`, `$skip`, `$top` and `$count`, and any `$filter` on
  bins.** They are standard OData V4, but SAP's pages for these APIs don't show them, and `$metadata`
  could restrict them.
- **How SAP splits large answers.** We expect `@odata.nextLink`, as in other SAP V4 services. If SAP sends
  a short answer without one, we still ask for the rest, until an answer is empty.
- **Whether the change time of a bin moves when only its stock changes.** Don't rely on it for
  occupancy; read all bins, or use the stock.

## Sources

- SAP Help, S/4HANA Cloud Public Edition:
  [warehouses](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/8da5908f1393472fa1577416147a8f61.html),
  [storage bins](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/5786ed0ab7794615a4faa703d7602755.html),
  [orders and tasks](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/5683fb4b34fa415b9c9a3401d1de3fab.html),
  [physical stock](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/39edd13f47224035abd3d0263708dfb0.html),
  [outbound delivery orders](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/b8a65ca52f4f4db59eeed8dd74876260.html),
  [inbound deliveries](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/e11b177afd1445ce9b5ff7666088c7c5.html),
  [events of warehouse orders](https://help.sap.com/docs/SAP_S4HANA_CLOUD/c46da892efa14cea8347e9b872199d6f/5b35b43efc9d44f79a77e82399587c8d.html)
- Codes:
  [delivery status](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/79f19e5be88b4b35a741169d7189d129/07b246418b9d49f08338a15cf0c6fcbc.html),
  [not relevant](https://help.sap.com/docs/SAP_SERVICE_ASSET_MANAGER/f15c174c3c3647088d38fb220e42c006/88ba1687f4a844738d9a92b2f8bae2ae.html),
  [process categories](https://help.sap.com/docs/SAP_S4HANA_BEST_PRACTICES/78be832e03dd6e53acaed719341361fa/8f26cad3e59d475899acbcaec27e3878.html),
  [ewm-cloud-robotics](https://github.com/SAP-archive/ewm-cloud-robotics)
- Sandbox:
  [using an API key](https://help.sap.com/docs/SAP_API_BUSINESS_HUB/e56a6c50d31541ea826021dc8e721a53/2885d152cf7e4d3aae499c79abd27d0f.html),
  [trying out APIs](https://help.sap.com/docs/SAP_API_BUSINESS_HUB/e56a6c50d31541ea826021dc8e721a53/6a86b2433feb43899a9639d080dba752.html)
- [SAP Cloud SDK for Java, S/4HANA OData V4 module](https://central.sonatype.com/artifact/com.sap.cloud.sdk.s4hana/s4hana-api-odata-v4/4.32.0)
  on Maven Central. It has SAP's own licence, so nothing from it is copied here.
