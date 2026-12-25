# Sync strategy

How each kind of record gets from SAP into our database, and what SAP's behaviour has to do with it. The
[primer](ewm-primer.md) explains the concepts, and [decision 6](../decisions/0006-background-sync.md) gives the
reasons for the parts that are not about SAP.

## Per entity

| Entity           | Each run reads                                                 | Interval | Full sync, which notices what is gone |
| ---------------- | -------------------------------------------------------------- | -------- | ------------------------------------- |
| Warehouses       | Everything                                                     | 60 min   | Each run                              |
| Storage types    | Everything                                                     | 60 min   | Each run                              |
| Storage bins     | What has changed                                               | 10 min   | Once a day                            |
| Warehouse orders | What has changed, **and** what was finished without a change   | 2 min    | Once a week, on Sunday at 2:00        |
| Warehouse tasks  | The same                                                       | 2 min    | The same                              |
| Physical stock   | Everything, and adds it to the history                         | 30 min   | Each run                              |
| Deliveries       | What has changed, on the header or on an item; both directions | 5 min    | Once a week, on Sunday at 2:00        |

The first sync of an entity is always a full one, and one can be started by hand at any time.

All of it happens for one warehouse after the other. The warehouses come from our own copy, or from SAP while
that is empty.

`apps/api/src/sync/application/entity-syncs.ts` is this table as code.

### Why like this

- **Warehouses and storage types** have no time of change, and there are few of them.
- **Storage bins** have one, but it doesn't move when only the stock in the bin changes. In the sandbox, 209
  of 216 bins with a movement were moved after their last change. So whether a bin is empty, and its weight,
  can be up to a day old. For occupancy, use the physical stock.
- **Orders and tasks** can be confirmed or canceled long after the time that SAP gives as their last change; see
  [below](#why-a-second-query).
- **Physical stock** has no time of change. A record can also vanish, for example when a bin is picked empty,
  and only a complete read shows that.
- **Deliveries:** 34 of 39 headers in the sandbox are older than one of their items, so both are asked. A delivery
  is stored with all of its items, in one transaction.

## Which changes a run asks for

```
              high-water mark: the latest change that we have seen
                       │
   ────────────────────┼───────────────────────────► time in SAP
        ◄── overlap ──►│
        │              │
        └─ a delta reads everything from here on
```

- **The high-water mark is SAP's time, not ours.** It is the latest time of change, confirmation or
  cancellation among the records that arrived. So it doesn't matter when the two clocks differ.
- **It is never later than the start of the run.** A record can change while we read the others, after its own
  page has passed.
- **It never goes back, and it moves only when a whole run has succeeded.** That happens in the transaction
  that marks the run as succeeded. A failed run keeps the records it has stored, and the next one reads
  the same period again.
- **The overlap** is five minutes by default. We don't know how long SAP takes from the time it writes into a
  record until we can read it, so some records are read twice. That costs little, because an unchanged record is
  not written.
- **It belongs to one system.** After a change of `SAP_ADAPTER`, no watermark counts any more. The
  records and the list of warehouses are still those of the old system, though, so
  [start with an empty database](../../README.md#use-the-sap-sandbox).

Records come in pages, sorted by their key. A list is not a snapshot: when a record disappears while the list is
read, the next one can be missed. A full sync then marks it as deleted, although SAP still has it. The next run that
reads it brings it back: for the stock that is the next one, for an order, a task or a delivery the next one after
it changes, or the next full sync. Only the stock loses records all the time, so this is rare for the others.

## When orders, tasks and deliveries are read in full

SAP lists what has changed, but not what it has deleted, for example when old documents are archived. So these
three are read in full once a week, on Sunday at 2:00 in `TIME_ZONE`. The weekdays and the hour can be set.

There is no second schedule for it. Every run asks whether there was such an hour since the last full sync, and if so,
it becomes a full one. When the API was off at that hour, the first run after it makes up for it.

## Why a second query

In the sandbox, 21 of 337 tasks were confirmed or canceled after their last change. Most of them by seconds,
but two by 83 minutes:

```
   10:00  last change of the task, as SAP says
   10:05  the sync reads everything that has changed. High-water mark: 10:04
   11:23  the task is confirmed. Its last change is still 10:00
   11:25  "changed since 09:59" would find it only with a very long overlap
          "confirmed since 11:18" finds it
```

An overlap of two hours would find these two, but nobody knows whether the next one takes three. So the adapter
asks twice, first for changes and then for work that was finished since. It returns each record once. The filter by
time of confirmation is verified, for orders and for tasks.

The second query is in `apps/api/src/ewm/adapters/changed-work.reader.ts`, behind the port. It is
a quirk of SAP, and the sync only wants to know what is new.

## What is stored

- **Every entity has its own table,** with the key from SAP and the warehouse as a unique constraint. A task is
  identified by its number alone, because SAP changes the rest of its key when it is confirmed.
- **A hash of the content** decides whether a record is written. The same content arrives often: in the overlap,
  and in every full sync.
- **`firstSeenAt` and `lastSeenAt`** say when we saw it, in our time.
- **`deletedAt`** is set when a full sync no longer sees a record. Nothing is ever removed. If SAP has it
  again, it comes back.
- **`stock_snapshots`** gets the stock of each successful run, added up per product, batch, stock type and bin. It
  is kept for 30 days by default.
- **`stock_daily_totals`** has the stock at the end of each day, per storage type, product and unit: the quantity,
  and in how many bins it was. It is kept for 365 days by default; see [below](#the-history-of-the-stock).
- **`sync_runs`** has one row per warehouse and attempt, also kept for 30 days.

### The history of the stock

SAP only knows the stock of this moment, so the past is what we have written down:

```
each run, every 30 min     stock_snapshots      one row per product, batch, stock type and bin     30 days
                                │
                                │  the last snapshot of each finished day
                                ▼
once a day                 stock_daily_totals   one row per storage type, product and unit         365 days
```

- **When:** the first successful run after midnight in `TIME_ZONE` adds up the day before. It looks for every finished
  day that has snapshots but no totals. So the first one after an update also does all earlier days, and a
  day that was missed is made up for.
- **Once:** a day that has its totals is never touched again. Running it twice changes nothing.
- **Before snapshots are removed:** if adding up fails, they stay, and the next run tries again.
- **A day without a snapshot has no totals.** This is "not known", not "no stock". A warehouse without any stock looks the
  same, because an empty snapshot has no rows.
- **Another `TIME_ZONE`** only counts for the days after the change.

### For whoever reads these tables

- `deletedAt` means "SAP has it no more", not "it never happened". A system can archive old
  tasks, and a KPI about last month still needs them. For the present, ask for `deletedAt: null`.
- Orders, tasks and deliveries that SAP removes stay without a `deletedAt` until the next full sync, so for up to a
  week.
- Quantities with different units can't be added up, and neither can the numbers of bins of different products: a bin
  with two products counts for both.
- When a warehouse disappears, nothing is synced for it any more, and its other records keep their last
  state. Start from the warehouses that are not deleted.

## Settings

All of them are in [`.env.example`](../../.env.example).

| Variable                             | Default                  | Meaning                                              |
| ------------------------------------ | ------------------------ | ---------------------------------------------------- |
| `SYNC_ENABLED`                       | `true`                   | Whether this process syncs at all                    |
| `SYNC_MANUAL_TRIGGER_ENABLED`        | on, except in production | Whether the API may start a sync                     |
| `SYNC_<ENTITY>_EVERY_MINUTES`        | the table above          | 1 minute to 1 day                                    |
| `SYNC_STORAGE_BINS_FULL_EVERY_HOURS` | `24`                     | How old the state of a bin can get                   |
| `SYNC_FULL_WEEKDAYS`                 | `sunday`                 | When orders, tasks and deliveries are read in full   |
| `SYNC_FULL_HOUR`                     | `2`                      | The same: the hour, in `TIME_ZONE`                   |
| `SYNC_OVERLAP_MINUTES`               | `5`                      | How far a delta goes back behind the high-water mark |
| `SYNC_STOCK_RETENTION_DAYS`          | `30`                     | How long the stock of every sync is kept             |
| `SYNC_STOCK_DAILY_RETENTION_DAYS`    | `365`                    | How long the daily totals of the stock are kept      |
| `TIME_ZONE`                          | `UTC`                    | When a day begins and when it is night               |

## What the sandbox showed

`pnpm test:sandbox` syncs everything twice into an empty database. On 2026-12-25, all of it arrived, and the
second sync wrote nothing:

| Entity           | Records | Time  | Read by the second sync |
| ---------------- | ------- | ----- | ----------------------- |
| Warehouses       | 4       | 0.8 s | 4                       |
| Storage types    | 51      | 1.5 s | 51                      |
| Storage bins     | 2,108   | 3.2 s | 137                     |
| Warehouse orders | 294     | 1.3 s | 7                       |
| Warehouse tasks  | 337     | 1.6 s | 9                       |
| Physical stock   | 199     | 1.6 s | 199                     |
| Deliveries       | 39      | 2.9 s | 3                       |

Nothing in the sandbox is open or changes, so how a delta follows real work is only proven with
[the mock](../../apps/sap-mock).
