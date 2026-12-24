# @ewm-pulse/sap-mock

A local stand-in for the SAP EWM OData APIs, so that ewm-pulse runs without access to SAP. It has the
same addresses, entity sets, field names and formats as SAP, for the part that ewm-pulse reads. The
[primer](../../docs/sap/ewm-primer.md) explains the APIs and the concepts behind them.

It is not made by SAP, contains no SAP code, and all of its data is invented.

## Run it

`pnpm dev` in the root starts it with everything else. On its own:

```bash
pnpm --filter sap-mock dev
```

It needs no build, because Node runs TypeScript directly.

| Variable        | Default     | Meaning                                                             |
| --------------- | ----------- | ------------------------------------------------------------------- |
| `SAP_MOCK_PORT` | `3110`      | Change `SAP_BASE_URL` too, so that the API finds it                 |
| `SAP_MOCK_HOST` | `localhost` | Where it listens                                                    |
| `SAP_MOCK_SEED` | `1`         | Another number gives other data. The same number gives the same     |
| `SAP_MOCK_SIZE` | `medium`    | `small` has 2 warehouses, `medium` 3 with about 950 bins, `large` 4 |

## The data

- Every warehouse has a rack for pallets that come and go, shelves that rarely change, and areas for
  goods receipt and goods issue.
- Goods arrive with inbound deliveries, are put away, and leave with outbound deliveries a week later.
  Stock, bins, tasks and deliveries always agree with each other.
- There are 30 days of history. It goes on with the clock: open tasks get confirmed and new ones appear.
- Each day is generated from the seed and its date alone. So a restart changes nothing, and a document
  keeps its number.
- Most work is done during the day, but there is some at every hour, so a sync always finds changes.
- One order in twenty is canceled and replaced by another one. As in SAP, its tasks then have a time of
  confirmation although nothing moved.
- Some tasks are confirmed later than their last change says, a few of them by more than an hour. SAP does
  the same, and whoever reads only changes must cope with it.
- Only codes that are verified are used. There are no waiting tasks.

## What it supports

`$filter` (`eq`, `ne`, `gt`, `ge`, `lt`, `le`, `and`, `or`, parentheses), `$select`, `$orderby`, `$top`,
`$skip`, `$count=true`, and `$expand` for the items of a delivery. Anything else gets a 400 with an
explanation, so that a query the mock doesn't understand never looks like an empty answer.

Answers have at most 500 records. The rest is behind `@odata.nextLink`, even when `$top` asks for more.

## Layout

| Folder           | Contents                                                |
| ---------------- | ------------------------------------------------------- |
| `src/simulation` | The warehouses and their work. Knows nothing about SAP  |
| `src/services`   | One file per area: turns the simulation into SAP fields |
| `src/odata`      | Queries and answers. Knows nothing about warehouses     |

Tests can start it inside their own process with `createSapMock({ seed, size, now, maxPageSize })`.
