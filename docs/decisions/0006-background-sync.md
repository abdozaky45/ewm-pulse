# 6. Background sync

- Status: accepted
- Date: 2026-12-25

## Context

The dashboard must be fast and keep working when SAP is slow or down, and it needs a history that SAP doesn't
keep. So the data has to be copied into our own database. SAP limits how: its sandbox refuses more than three
requests at once, not every record says when it has changed, and some say it wrongly.

## Decision

- **A strategy for each entity,** and not one for all. Whatever has a time of change that can be used is read by
  changes, the rest in full. [sync-strategy.md](../sap/sync-strategy.md) has the table and what we measured.
- **A second query for finished work.** SAP can confirm a task more than an hour after what it calls the last
  change. So the adapter also asks by time of confirmation, instead of relying on a longer overlap.
- **A high-water mark in SAP's time, per entity and warehouse.** It moves in the transaction that marks the run as
  succeeded, so it can't be ahead of the data.
- **Writes that can be repeated.** SAP's key is unique in our tables, and a hash of the content decides whether
  anything is written. Every retry, overlap or full sync is therefore harmless.
- **Deleted records are only marked,** and only by a full sync that has read everything.
- **A full sync of orders, tasks and deliveries once a week,** on Sunday at 2:00 by default. SAP doesn't list what it
  has deleted. Every run compares the time of the last full sync with this schedule, so a turn that was missed is
  made up for by the next run. Added on 2026-12-25, after the first version left it to be started by hand.
- **A history only for the stock.** Orders, tasks and deliveries have the times that a KPI needs in
  themselves. The stock doesn't, so each run adds its sum per product and bin to a history. It is kept for 30 days
  by default: with 30 minutes between two runs, 10,000 products in bins already make 14 million rows.
- **One total per day and storage type for a longer look back,** kept for 365 days by default. It is the stock at the
  end of the day, not an average, because that is what people compare. It is made by the stock sync itself, for every
  finished day that has none yet. So there is no job of its own that could be missed. Added on 2026-12-25.
- **BullMQ behind a `QueuePort`.** The use cases only know "run these jobs at these intervals" and "run this one
  now".
  - One queue per entity with a global concurrency of 1. The limit is in Redis, so a second API doesn't start a
    second run.
  - Four attempts, after pauses of about 10, 20 and 40 seconds. A retry only does the warehouses that have
    failed. After that, the next turn is the retry.
  - The schedule survives a restart. A turn that was missed runs at once.
- **At most two requests to SAP at a time,** counted in the adapter. That is where all requests pass, so it
  also holds for the status page and for whatever comes later.
- **One row per attempt in `sync_runs`,** also for failed ones. The Sync page and `GET /sync/status` read only this
  table and the counts, not the queue. So they still work when Redis is down.
- **Whether the data is late depends on the interval.** An entity is as good as its worst warehouse: failed, when
  the latest attempt of one has failed; late, after a missed turn.
- **`POST /sync/trigger` is off in production,** because anybody who reaches the API could use it. That changes
  with authentication.

## Alternatives considered

- **One overlap that is long enough,** instead of a second query. Rejected: we have seen 83 minutes, and don't know
  the longest. It would also read hours of work every two minutes.
- **Our own time as the watermark.** Rejected: if our clock is ahead of SAP's, changes are lost without a trace.
- **A schedule of its own for full syncs.** Rejected: it could meet the other one, and would have to be caught up after
  a pause. Instead, every run looks at when the last full sync was.
- **A full sync every seven days,** counted from the last one. Rejected: it would come at the hour of the first sync,
  probably in the middle of a working day.
- **Updating today's total with each sync.** Rejected: a number that is still changing would look like a final one. For
  today there is the stock itself.
- **Events of SAP.** Not possible here: they need a system and an event broker of our own. They would also not
  replace the sync, because an event can get lost.
- **Storing SAP's answers as they are,** and mapping them later. Rejected: we would keep fields we don't need, among
  them names of people.
- **One table for all entities, with JSON.** Rejected: the KPIs need columns, types and indexes.
- **A separate process for the sync.** Not yet. One process is simpler to run, and `SYNC_ENABLED=false` already allows
  an API that only answers.

## Consequences

- Redis is now needed for the sync, but not for reading. If it loses its data, the API registers the schedule
  again.
- The limit of two requests holds per process. Whoever runs several APIs lets only one of them sync.
- Orders, tasks and deliveries that SAP deletes are noticed up to a week later. Until then an open one still counts
  as open.
- A new column stays empty in old records until a full sync. The `sync-entity` skill says how to start one.
- The time in `sync_runs` includes waiting for the other entities, because all of them share the two requests.
- Two systems must not share a database. After a change of `SAP_ADAPTER`, the sync would ask the new system for the
  warehouses of the old one until the list of warehouses is synced again, receive nothing, and mark their records
  as deleted. So the README starts with an empty database.
