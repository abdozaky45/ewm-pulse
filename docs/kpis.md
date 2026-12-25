# KPIs

What each number means, how it is calculated, and what it can't tell. The code follows this page: change the
definition here first. The [`new-kpi` skill](../.claude/skills/new-kpi/SKILL.md) says how to add one.

All KPIs read only our own database, never SAP. [sync-strategy.md](sap/sync-strategy.md) says how the data gets there,
and the [primer](sap/ewm-primer.md) explains the terms.

## Overview

| KPI                                 | Question                                                            | Endpoint                           | About     |
| ----------------------------------- | ------------------------------------------------------------------- | ---------------------------------- | --------- |
| [Overview](#overview-1)             | How is the warehouse doing right now?                               | `GET /api/v1/kpis/overview`        | Now       |
| [Throughput](#throughput)           | How much work gets done, and when?                                  | `GET /api/v1/kpis/throughput`      | The range |
| [Task aging](#task-aging)           | Is work lying around, and for how long?                             | `GET /api/v1/kpis/task-aging`      | Now       |
| [Cycle time](#cycle-time)           | How long does it take from the need for a movement until it's done? | `GET /api/v1/kpis/cycle-time`      | The range |
| [Bin utilization](#bin-utilization) | How full is the warehouse?                                          | `GET /api/v1/kpis/bin-utilization` | Now       |
| [Stock](#stock)                     | What do we have, where is it, and is it getting more or less?       | `GET /api/v1/kpis/stock`           | Both      |
| [Deliveries](#deliveries)           | What still has to come in or go out, and what is late?              | `GET /api/v1/kpis/deliveries`      | Now       |

## Rules for all of them

### Parameters

| Parameter       | Meaning                                                                                                                                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `warehouseCode` | One warehouse. Without it, all warehouses that SAP still has. An unknown one is a 404                                                                                                                                         |
| `preset`        | `today`, `last24Hours`, `last7Days` or `last30Days`. The last two have whole days, and today is one of them                                                                                                                   |
| `from`, `to`    | Instead of a preset: two days, such as `2026-03-01`, which begin at midnight in `timeZone`, or two moments with an offset, such as `2026-03-01T06:00:00+01:00`. `to` is not part of the range, and is now when it is left out |
| `timeZone`      | When a day begins, for example `Europe/Berlin`. By default `TIME_ZONE` from the settings                                                                                                                                      |

- Every endpoint accepts and checks all four, so a page can send the same ones everywhere. **A KPI about now ignores
  the range:** we don't know which tasks were open last Tuesday.
- Without a range, it is `last7Days`, for the stock `last30Days`.
- A range has at most 366 days, and with hourly numbers 14 days. A part of it that lies in the future is cut off.

### Which records count

- **Now:** only records that SAP still has (`deletedAt` is empty).
- **The past:** throughput, cycle time and the canceled-task rate **keep tasks that SAP has deleted since**
  (`deletedAt` is set). Systems archive old documents, and last month's throughput must not shrink because of that.
- **Open** means neither confirmed nor canceled. A code that we don't know counts as open, too: we know the
  codes for confirmed and canceled, so whatever it is, it isn't finished.
- **Canceled work** never counts as done. It only appears in the canceled-task rate.
- **Only warehouses that SAP still has.** The records of others keep their last state for ever, so their
  open tasks would never go away.

### Time

- The times of tasks, orders and deliveries are SAP's, which it reports in UTC. Now is the time of our server.
- A range includes its first moment and excludes its last, so nothing counts twice.
- **Everything is in UTC, unless `TIME_ZONE` says otherwise.** So "today" begins at midnight UTC, a day of any chart goes
  from midnight to midnight UTC, and the dashboard names the zone with every time: "All times in UTC" in the header,
  "As of Dec 25, 11:15 UTC" on a card, and "Day (UTC)" below a chart. With `TIME_ZONE=Europe/Berlin`, all of them say so.
- **Days follow the clocks of `timeZone`.** When these change, a day has 23 or 25 hours, and so many hourly numbers.
  Each number says from when until when it counts. The first and the last one can be shorter than the others,
  because the range cuts them.
- The days of the stock are the exception; see [Stock](#stock).

### How fresh the numbers are

- **`asOf`** is the last successful sync of the data behind the KPI. When it needs several kinds of data or
  warehouses, it is the oldest of them: everything is at least as recent as this. It is `null` when
  something was never synced.
- **`stale`** says whether that is too long ago, by the rule of the Sync page: more than twice the interval of that
  kind of data. A stale answer is still an answer.
- **`timeZone`** says what to show the times of an answer in.
- An answer may come from a cache. A sync empties it, so what you see is what `asOf` says.

### Percentages

They have one decimal, and are `null` when there is nothing to compare with, for example the change since a day
without any work.

## Overview

**How is the warehouse doing right now?** One request for the top of the dashboard.

| Number                | Formula                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `openTasks`           | Open tasks, all and by type                                                                                         |
| `tasksConfirmedToday` | Tasks confirmed since the start of today in `timeZone`                                                              |
| `throughput`          | Tasks confirmed in the last 24 hours and in the 24 hours before, and the change: (last − previous) ÷ previous × 100 |
| `openWarehouseOrders` | Open orders, all and by status: nobody has begun, in process, or a code that we don't know                          |
| `binUtilization`      | [Occupied bins](#bin-utilization) ÷ all bins × 100                                                                  |
| `openDeliveries`      | Open and overdue [deliveries](#deliveries), inbound and outbound                                                    |
| `canceledTasks`       | Tasks canceled in the range ÷ tasks confirmed or canceled in the range × 100                                        |

- **Source:** `warehouse_tasks` (status, type, confirmed_at, canceled_at), `warehouse_orders` (status), and those of
  the KPIs below.
- **Range:** only `canceledTasks` uses it.
- `tasksConfirmedToday`, `throughput` and `canceledTasks` keep tasks that SAP has deleted since. The others don't.
- **`asOf`** is that of the oldest data behind it, usually the stock, which is synced every 30 minutes. Tasks are newer.
- The last 24 hours end now, but the last sync was a little earlier. When it is a while ago, they look
  worse than they were. `stale` warns about that.

## Throughput

**How much work gets done, and when?**

- **Formula:** the number of tasks with status confirmed, by the hour or day of `confirmed_at`, and by type.
- **Parameter:** `bucket` is `hour` or `day`. By default, hours for up to two days, and days for more.
- **Source:** `warehouse_tasks`: status, type, confirmed_at. Tasks that SAP has deleted since still count.
- Hours and days without any task are there, with zeros.
- **The hour or day that goes on** has `isFinal` false. Its number still grows, so it says nothing about a drop. The
  chart shows it lighter, as "today so far" or "this hour so far".
- **Caveats**
  - It counts movements, not pieces: one task can move a screw or a full pallet.
  - A posting change or a count is a task, too, though nothing moves. That is why it is split by type.

## Task aging

**Is work lying around, and for how long?**

- **Formula:** open tasks by now − `created_at`, and by type: less than 1 hour, 1 to 4, 4 to 24, and 24 hours or more. A
  task that is exactly one hour old belongs to the second group. `oldestCreatedAt` is when the oldest one was created.
- **Source:** `warehouse_tasks`: status, type, created_at, deleted_at.
- **Caveats**
  - Old doesn't mean late. Work can be planned hours ahead.
  - A task that was deleted in SAP while it was open still counts until the next weekly full sync.

## Cycle time

**How long does it take from the need for a movement until it's done?**

- **Formula:** the median and the 90th percentile of `confirmed_at` − `created_at`, in seconds, per type: for the whole
  range, and for each day of `confirmed_at`. Nine out of ten tasks took no longer than the 90th percentile.
- **Percentiles** are interpolated between the two nearest values (`percentile_cont` in PostgreSQL). So the median
  of 10 and 20 is 15.
- **Source:** `warehouse_tasks`: status, type, created_at, confirmed_at. SAP always sends the time of creation. Tasks
  that SAP has deleted since still count.
- A day or a type without a confirmed task is not listed with a zero, because there is no value.
- **Caveats**
  - It includes the time a task waits for somebody. SAP doesn't say when the work on a single task began.
  - A task that is created and confirmed in one step takes no time. Half of those in the sandbox took 22
    seconds or less.
  - The median of the range is not the average of the daily ones.

## Bin utilization

**How full is the warehouse?**

- **Formula:** occupied bins ÷ all bins × 100, overall and per storage type. **A bin is occupied when there is stock
  with a quantity above zero in it.**
- **Source:** `storage_bins` (bin_code, storage_type_code, deleted_at) and `physical_stock` (bin_code, quantity,
  deleted_at).
- SAP has its own field for empty bins. We don't use it, because SAP doesn't tell us when it changes, so ours can
  be a day old. In the sandbox both agree for 2,107 of 2,108 bins. The other one is not empty
  for SAP, but there is no stock record for it.
- A storage type code belongs to its warehouse, so the same code in two warehouses gives two lines.
- **Caveats**
  - It counts bins, not space. One box in a pallet position makes it occupied.
  - Areas such as goods receipt are bins, too, and SAP has no field that tells them apart. Look at the storage type.
  - Stock on a forklift is in no bin.

## Stock

**What do we have, where is it, and is it getting more or less?**

- **Every number is per unit,** because 5 pieces and 3 kilograms can't be added up. The unit with the most
  records comes first.

| Number          | Formula                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------- |
| `quantity`      | The sum of all stock now                                                                     |
| `topProducts`   | The products with the largest sum, and in how many bins they are. `top` says how many (10)   |
| `byStorageType` | The sum and the number of bins per warehouse and storage type                                |
| `trend`         | The sum at the end of each day in the range, and that of now for today, with `isFinal` false |

- **Source:** `physical_stock` (product_code, unit, quantity, bin_code, storage_type_code, deleted_at) for now, and
  `stock_daily_totals` for the trend.
- **The days of the trend are those of `TIME_ZONE`,** whatever `timeZone` asks for, because the totals were made
  with it.
- **A day in the trend is `null` when we don't know it:** before the first sync, or when a warehouse was not
  synced on that day but later again. Without it, the sum would drop and rise for no reason.
- **Caveats**
  - A large quantity doesn't mean much money or space. SAP's API has no prices.
  - Stock of every type counts, also blocked stock and stock in quality inspection.
  - The history begins with the first sync. SAP doesn't have one.

## Deliveries

**What still has to come in or go out, and what is late?**

| Number          | Formula, for inbound and outbound deliveries                           |
| --------------- | ---------------------------------------------------------------------- |
| `open`          | Deliveries that are not completed                                      |
| `byStatus`      | Those by status: not started, partial, or a code that we don't know    |
| `overdue`       | Open deliveries whose due date is before now                           |
| `overdueByDays` | Those by how long: less than 1 day, 1 to 3, 3 to 7, and 7 days or more |
| `notDue`        | Open deliveries whose due date is still to come                        |
| `withoutDate`   | Open deliveries without a due date                                     |

- **Source:** `delivery_orders`: direction, completion_status, planned_at, planned_goods_issue_at, deleted_at. The status
  is combined from the items. A delivery without a relevant item is not open.
- **The due date is what the warehouse has to achieve.** An inbound delivery is due when it should arrive (`planned_at`),
  an outbound one when the goods should leave (`planned_goods_issue_at`). When it should arrive at the customer doesn't
  matter here.
- SAP plans the goods issue of each item. For the delivery, we take the earliest one of the items that haven't left yet.
- **Aging is about the due date.** SAP's API doesn't say when a delivery was created, so we can't say how long
  one has been open.
- **Caveats**
  - Outbound deliveries that were synced before 25 December 2026 have no due date until the next full sync, and are
    counted in `withoutDate`. The [README](../README.md#update-an-existing-database) says how to start one.
  - An inbound delivery is open until everything is put away, not only until the truck has arrived.

## What the sandbox can show

The sandbox has SAP's test data from 2019 to 2025, and none of its tasks or orders is open. Checked on 2026-12-25:

| KPI             | In the sandbox                                                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overview        | Bins and deliveries. Everything about tasks and orders is 0, and its percentages are `null`                                                               |
| Throughput      | Only with a range in the past, such as August 2024                                                                                                        |
| Task aging      | Nothing: there is no open task                                                                                                                            |
| Cycle time      | Only with a range in the past                                                                                                                             |
| Bin utilization | Works: 194 of 2,108 bins are occupied                                                                                                                     |
| Stock           | Works, with two units. The trend begins with the first sync, and nothing changes                                                                          |
| Deliveries      | 5 inbound and 1 outbound delivery are open. The inbound ones have been overdue for years. Not checked: whether the outbound one has a planned goods issue |

[The mock](../apps/sap-mock) shows all of them. During the day, a few deliveries are always overdue: inbound ones until
they are put away, and outbound ones until the goods issue is posted.

## What we can't measure

Checked in the `$metadata` of the sandbox on 2026-12-25.

| Question                               | What is missing                                                           |
| -------------------------------------- | ------------------------------------------------------------------------- |
| How long has this delivery been open?  | SAP's API has no time of creation for deliveries, only of the last change |
| How long do goods wait to be put away? | SAP has the time of the goods receipt on the task, but we don't sync it   |
| How much does each person do?          | We don't read the names of people, on purpose                             |
| How many tasks were open last Tuesday? | We store the present state of a task, not each of its changes             |
