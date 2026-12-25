# 8. Dashboard

- Status: accepted
- Date: 2026-12-25

## Context

The KPIs need pages. Somebody opens them in the morning on a laptop, others leave them open all day on a tablet in the
warehouse. They must see at a glance what is wrong, trust the numbers, and be able to send a colleague exactly what
they see. The project also needs a way to show itself to people who have neither SAP nor data.

## Decision

- **The filters are in the address.** `?warehouse=WH01&range=last30Days`, or `from` and `to` for two days. So a view can
  be shared, survives a reload, and "back" undoes a change. The usual values, all warehouses and the last seven days,
  are left out. Links to other pages keep the filters. A value that makes no sense counts as none, and a warehouse
  that doesn't exist (any more) is shown as "not found", rather than silently showing all of them.
  - The last day of a custom range belongs to it, because that is what people mean. The API wants the day after. Only
    `toRangeQuery` knows about this.
  - Choices of a single card, such as hourly or daily, are in the address as well, but don't follow to other pages.
  - Where a filter changes nothing, it stays in its place but is switched off, and says why: the range for deliveries,
    and both on the Sync page. If it vanished, people would look for it. If it could be used, they would believe that
    it does something.
- **Days are those of the warehouse, not of the browser.** The web app sends plain days, and the API knows when they
  begin. Every answer says its time zone, and the app writes all times in it. Two people in two countries see the
  same.
- **One card for everything.** `DataCard` handles loading, empty, error and stale, and says how recent the data is.
  Charts, tables and tiles are built on the same rules, so no page can forget one of them. A card without data
  explains why, because "no open tasks" is good news and not a fault.
- **Before the first sync is complete, a card shows no numbers** and says why. Everything is zero then, and "no open
  tasks: everything is done" would be good news that nobody has checked.
- **An error replaces the numbers** of its card, also when there are older ones. A number that may be wrong looks just
  like a right one. The other cards go on.
- **Every chart is also a table,** made from the same rows. Its drawing has a label with its kind, its size and its
  range. Bins per storage type are a list of bars instead of a chart, since there can be fifty of them with long names.
- **Colours belong to things.** Picking is orange on every page, also when a filter hides everything else.
- **Pages ask again every minute,** as often as the fastest sync could bring something. They stop in a hidden tab, and
  ask at once when somebody comes back. The old numbers stay, slightly faded, until those of a new filter are there.
- **The overview always shows the last seven days** of throughput, whatever the range. It should look the same every
  morning. The page about tasks follows the range.
- **`pnpm demo` starts everything** with the mock, in a database of its own that begins empty. The clock of the mock
  begins a day ago and catches up in a minute, so the first thing one sees is a warehouse at work. It uses the built
  apps, because that is what a visitor would get.
  - The history of the stock can't come from a sync, which knows only the present. The demo writes the last 30 days
    into the database, calculated by the same simulation that the mock runs. The mock itself still answers only what
    SAP would.

## Consequences

- A new page is mostly a list of cards. The `dashboard-card` skill says how to make one.
- Component tests replace the hooks of a card and check its states with one shared helper. jsdom doesn't draw charts,
  so the tests read their tables. A few browser tests check that filters, requests and pages work together.
- Several cards ask for the same data. TanStack Query turns this into one request.
- With two or more units of stock, the user has to choose one. Pieces and kilograms can't be added up.
- The demo and the browser tests can't run at the same time, because both build and serve the same files.
- The pictures in the README show the demo. After a change that can be seen, they have to be taken again by hand;
  [e2e/README.md](../../e2e/README.md) says how.

## Alternatives

- **A store for the filters,** with or without the browser's storage: simpler, but nobody could share what they see.
- **Pushing changes to the browser** instead of asking: the data changes only with a sync, once a minute at best. That
  is not worth a second kind of connection.
- **Smoothing over a failed request** with the last known numbers: less noise, but then "as of" would be the only hint
  that something is wrong, and few people read it.
- **A fixed set of demo data** in the database: quicker to start, but it would be out of date the next day, and it would
  not show the sync.
