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

| What we read     | Fields we need, besides the key                                                                                                                    | Field for "changed since"                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Warehouses       | none; the API has no name for a warehouse                                                                                                          | none                                                                |
| Storage types    | none; the API has no name for them either                                                                                                          | none                                                                |
| Storage bins     | storage type and section, empty, full, the three blocks, weight, last movement                                                                     | `EWMStorageBinLastChgDateTime`; see [Traps](#traps)                 |
| Warehouse orders | status, queue, activity area, resource, created, started, confirmed, latest start                                                                  | `WhseOrderLastChgUTCDateTime`                                       |
| Warehouse tasks  | status, process category, order, product, batch, planned, actual and difference quantity, both bins, queue, resource, delivery, created, confirmed | `WhseTaskLastChgUTCDateTime`                                        |
| Physical stock   | warehouse, product, batch, stock type, quantity, bin, handling unit, goods receipt, expiry                                                         | none                                                                |
| Deliveries       | warehouse, type, partner, planned time; per item: product, quantity, three statuses, planned and actual goods issue                                | `EWMDelivLastChangeUTCDateTime`, on the header **and** on each item |

All of them accept `$filter` with `eq`, `ge` and `and` on the fields above, as well as `$select`, `$orderby`,
`$top`, `$skip` and `$count`. Deliveries also accept `or`. Orders, tasks and deliveries have `$expand`.
`$metadata` excludes the statuses, weights and volumes on the header of an outbound delivery from filters and
sorting.

There are more EWM APIs that we don't use: resources, available stock, fixed bin assignments and
physical inventory.

## Codes

| Field                                                                                          | Values                                                                            |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `WarehouseTaskStatus`                                                                          | empty = open, `C` = confirmed, `A` = canceled; **assumed:** `B` = waiting         |
| `WarehouseOrderStatus`                                                                         | empty = open, `D` = in process, `C` = confirmed, `A` = canceled                   |
| `WarehouseProcessCategory`                                                                     | the table [above](#how-work-gets-done)                                            |
| `GoodsReceiptStatus`, `GoodsIssueStatus`, `PutawayStatus`, `PickingStatus`, `CompletionStatus` | `1` = not started, `2` = partially completed, `9` = completed; `0` = not relevant |

That waiting tasks exist is certain, because SAP documents them. Only their letter is assumed. Orders can
also be locked, but we don't know the letter. Any code we don't know becomes `unknown` in our types and never
fails a sync.

## Traps

- **A task changes its key when it is confirmed.** Open and canceled tasks have `WarehouseTaskItem` `0`,
  confirmed ones `1`. To recognise a task again, use the warehouse and the task number, not the full key.
- **A canceled task has a time of confirmation.** It is the time of the cancellation, and nothing was moved.
  Canceled orders can have one, too. Our types leave it out.
- **The change time of a task can be too early.** In the sandbox, 21 of 337 tasks were confirmed or
  canceled after their last change, most of them by seconds or minutes, but two by 83 minutes. Orders do the
  same, by up to 25 seconds. Whoever reads only changes must ask for the time of confirmation as well.
  Our adapter does.
- **A bin doesn't know that its stock changed.** Of 216 bins with a last movement, 209 were moved after their
  last change. For occupancy, use the stock.
- **A delivery header doesn't know that its items changed.** In the sandbox, 34 of 39 headers are older than
  one of their items. To find changed deliveries, look at both.
- **"Nothing" is not `null`.** References that are not set arrive as an empty string or as `"0"`. Only
  dates use `null`.
- **The planned goods issue is on the items.** The header of an outbound delivery has the planned departure from the yard
  (`PlannedOutOfYardUTCDateTime`) and the arrival at the customer (`PlannedDeliveryUTCDateTime`). When the goods should
  be booked out is `PlndGoodsIssueStartUTCDateTime` on each item, which can be `null`. The names are from the `$metadata`
  of the sandbox, read on 2026-12-25.
- **Only outbound headers have statuses,** and SAP can't filter by them. We use the statuses of the items in
  both directions.
- **Names of people.** Orders and tasks contain user names. We don't read them, because no KPI needs
  them.

## The sandbox

The Business Accelerator Hub offers a sandbox with SAP's test data.

- **Address:** `https://sandbox.api.sap.com/s4hanacloud`, followed by the service path.
- **Sign-in:** the header `APIKey` with your personal key. The README explains
  [how to get one](../../README.md#use-the-sap-sandbox).
- Without a key, or with a wrong one, it answers 401 with a gateway error in its own format:
  `{"fault":{"faultstring":"Invalid ApiKey","detail":{"errorcode":"…"}}}`.
- **It accepts 30 requests per second, and only 3 at once.** Beyond that it answers 500, not 429, with the code
  `policies.ratelimit.SpikeArrestViolation`. The adapter
  never sends more than 2 at once. If it still gets this answer, it waits and tries again.
- **Each key also has a quota over a longer time.** When it is used up, every request gets a 500 with the code
  `policies.ratelimit.QuotaViolation`, and trying again doesn't help. We reached it on 2026-12-25, after two runs of
  `pnpm test:sandbox` and several syncs in an hour. How large it is, and when it starts again, is not verified.

This is what `pnpm test:sandbox` found on 2026-12-24. Every API is there and has data:

| Entity set                       | Records | `$orderby` | `$skip` and `$top` | "Changed since" | "Finished since" |
| -------------------------------- | ------- | ---------- | ------------------ | --------------- | ---------------- |
| `Warehouse`                      | 4       | works      | works              | no such field   | not needed       |
| `WarehouseStorageType`           | 51      | works      | works              | no such field   | not needed       |
| `WarehouseStorageBin`            | 2,108   | works      | works              | works           | not needed       |
| `WarehouseOrder`                 | 294     | works      | works              | works           | works            |
| `WarehouseTask`                  | 337     | works      | works              | works           | works            |
| `WarehousePhysicalStockProducts` | 199     | works      | works              | no such field   | not needed       |
| `WhseInboundDeliveryHead`        | 29      | works      | works              | works           | not needed       |
| `WhseInboundDeliveryItem`        | 44      | works      | works              | works           | not needed       |
| `WhseOutboundDeliveryOrderHead`  | 10      | works      | works              | works           | not needed       |
| `WhseOutboundDeliveryOrderItem`  | 13      | works      | works              | works           | not needed       |

"Finished since" is the time of confirmation or cancellation. [sync-strategy.md](sync-strategy.md) says how our
database keeps up with all of this.

Most of it is in one warehouse. All tasks and orders are confirmed or canceled, and none is open. So the
sandbox shows that reading works, but not how work progresses.

## How sure we are

### Verified

| Fact                                                                                          | Source                                                                                                      |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Service paths, entity sets, keys, and the names and types of all 110 fields that the mock has | `$metadata` of the sandbox                                                                                  |
| Which query options work, and which fields can't be filtered                                  | `$metadata` of the sandbox, and its answers                                                                 |
| Large answers: 100 records and an `@odata.nextLink` without `$top`, everything with it        | The sandbox, with up to 2,108 records in one answer                                                         |
| Our adapter reads every record and knows every code                                           | The sandbox: the numbers of records are the same as SAP's `$count`                                          |
| Request and response format                                                                   | The sandbox, and SAP Help for S/4HANA Cloud Public Edition 2608, listed [below](#sources)                   |
| Empty for open tasks and orders                                                               | SAP Help. The sandbox has none                                                                              |
| `C` for tasks and orders, categories `1`, `2`, `3`                                            | SAP Help and the sandbox                                                                                    |
| `A` for canceled tasks and orders                                                             | The sandbox: 18 tasks, all without a moved quantity, and 16 orders that have only such tasks                |
| `D` for orders in process                                                                     | SAP's open-source project `ewm-cloud-robotics`, now archived                                                |
| Categories `4` and `7`                                                                        | SAP Best Practices, "Define Activities"                                                                     |
| Delivery statuses `1`, `2`, `9`, and `0`                                                      | SAP Help, "WIP Inbound Delivery Status Out" and "Extended Warehouse Clerk"; `1` and `9` also in the sandbox |
| Address, `APIKey` header, 401 format and rate limit of the sandbox                            | SAP Help for the Business Accelerator Hub, and the sandbox itself                                           |

### Not verified

- **The letter for waiting tasks.** `B` is an assumption, and the sandbox has no such task.
- **The letter for locked orders.** Unknown.
- **How open work looks while it progresses.** The sandbox has only finished work, and we can only read.
- **Other systems.** All of this is about the sandbox. An on-premise system can have an older release, with
  fewer fields.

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
  on Maven Central, from which the first version of this page came. It has SAP's own licence, so nothing
  from it is copied here.
