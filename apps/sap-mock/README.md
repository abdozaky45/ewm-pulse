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

| Variable              | Default     | Meaning                                                             |
| --------------------- | ----------- | ------------------------------------------------------------------- |
| `SAP_MOCK_PORT`       | `3110`      | Change `SAP_BASE_URL` too, so that the API finds it                 |
| `SAP_MOCK_HOST`       | `localhost` | Where it listens                                                    |
| `SAP_MOCK_SEED`       | `1`         | Another number gives other data. The same number gives the same     |
| `SAP_MOCK_SIZE`       | `medium`    | `small` has 2 warehouses, `medium` 3 with about 950 bins, `large` 4 |
| `SAP_MOCK_TIME_SCALE` | `1`         | How fast its time runs; see [below](#watch-a-day-in-minutes)        |

## The data

- Every warehouse has a rack for pallets that come and go, shelves that rarely change, and areas for
  goods receipt and goods issue.
- Goods arrive with inbound deliveries, are put away, and leave with outbound deliveries a week later.
  Stock, bins, tasks and deliveries always agree with each other.
- One delivery in eight is late, by one to nine days: all of it, or only some of its items, so that it is partly done
  for a while. A few deliveries are overdue at any time.
- There are 30 days of history. It goes on with the clock: open tasks get confirmed and new ones appear.
- Each day is generated from the seed and its date alone. So a restart changes nothing, and a document
  keeps its number.
- Most work is done during the day, but there is some at every hour, so a sync always finds changes.
- One order in twenty is canceled and replaced by another one. As in SAP, its tasks then have a time of
  confirmation although nothing moved.
- Some tasks are confirmed later than their last change says, a few of them by more than an hour. SAP does
  the same, and whoever reads only changes must cope with it.
- Only codes that are verified are used. There are no waiting tasks.

## Watch a day in minutes

`pnpm demo` does all of this by itself, with a day in one minute and a database of its own. By hand:

In real time there are about 20 new tasks an hour during the day, and 6 at night. To see more happen, make the
time of the mock run faster. In `.env`:

```bash
SAP_MOCK_TIME_SCALE=60
```

The mock then begins **a day ago**, and an hour passes every minute. After about 24 minutes it has caught up, and goes
on in real time. It never runs ahead, because no system has changes from the future.

- Start with an empty database, [as for another SAP system](../../README.md#use-the-sap-sandbox). In one with
  newer data, nothing new appears until the mock has caught up.
- A restart of the mock begins a day ago again.
- "Sync now" on the Sync page saves waiting for the next turn.

## The past

SAP can't say what the stock was last week, so the mock can't either. For a demo that should not begin with an empty
chart, `stockHistoryOf()` calculates it with the same simulation. Only `pnpm demo` uses it, and no route offers it.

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
