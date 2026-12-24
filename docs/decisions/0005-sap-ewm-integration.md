# 5. SAP EWM integration

- Status: accepted
- Date: 2026-12-24

## Context

The dashboard needs warehouse data from SAP EWM, but most people who run this project have no SAP system. It
must behave the same with invented data, with SAP's public sandbox and, one day, with a real system.

## Decision

- **One port, `SapEwmPort`, which only reads.** It returns our own types, page by page, and says for each
  list whether it can return only changes. Nothing outside `apps/api/src/ewm` knows SAP's names.
- **One OData adapter for every system.** The mock, the sandbox and a real system differ only in their address
  and in how to sign in. There is no separate code for development that could behave differently.
- **A mock server instead of a mock adapter.** `apps/sap-mock` answers over HTTP, with SAP's addresses, fields
  and formats. So development and tests go through the real query builder, paging, retries and mapping.
- **Data generated per day from a seed.** A restarted mock has the same documents with the same numbers, and
  tasks still progress with the clock. The sync can rely on both.
- **The mock is compared with the fields that SAP documents,** not only with our adapter. Otherwise both
  could share the same mistake. The records for this are invented: SAP's sample answers belong to SAP, so
  only names and types come from them. The mock rejects every query it doesn't understand.
- **SAP's answers are checked with zod** before they are mapped. An unknown code becomes `unknown`; a missing
  field is an error, because continuing would store wrong data.
- **Every failure of SAP is `unavailable`** in our API, with a code of its own. A 401 from SAP means that our
  key is wrong, not that the user has to sign in.
- **A small client of our own.** We need four options and one kind of request. It never follows a redirect
  or a link to another host, because the key would go along.
- **`GET /api/v1/sap/status` asks SAP directly,** as the only route that does. It is about the connection
  itself. The answer is kept for ten seconds, and an unreachable SAP is a normal result. `/health/ready` ignores
  SAP, because the dashboard works without it.
- **The sandbox test runs by hand.** CI has no key, and shouldn't fail because of somebody else's server.

## Verified and assumed

The [primer](../sap/ewm-primer.md#how-sure-we-are) lists every fact with its source. We checked them against
the sandbox on 2026-12-24:

- **Verified:** the sandbox offers all of these APIs, with data. The fields and types are the ones we expected.
  Sorting, paging and "changed since" work. The adapter read every record, and knew every code.
- **Corrected:** SAP sets a time of confirmation on canceled tasks, too. Our types now leave it out.
- **Still assumed:** the code `B` for waiting tasks. The code for locked orders is unknown.
- **Not visible in the sandbox:** open work, because everything in it is finished.

## Alternatives considered

- **A mock adapter that implements the port in memory,** as first planned. Kept, but only for unit tests: as the
  default it would leave the code that talks to SAP unused until the first real system.
- **SAP Cloud SDK.** Rejected: it brings its own way to configure destinations and generated classes for
  everything, for the few fields that we read.
- **Recorded answers** instead of a server. Rejected: they stand still, and can't answer another query.
- **OData V2.** Not needed: every API that we read has V4.

## Consequences

- A change in what we read touches several places. The `ewm-adapter` skill lists them.
- The mock has to grow with the adapter.
- The sync has to follow four rules, which the port and the primer explain:
  - A task is identified by its warehouse and number. SAP changes the rest of its key on confirmation.
  - "Only changes" needs a second question about confirmations: the change time of a task can be more than an
    hour older than its confirmation. [Decision 6](0006-background-sync.md) puts it into the adapter.
  - Bins don't change when their stock does, so occupancy can't be read by changes.
  - Stock can't be read by changes, only as a whole.
- A real system needs one more value for `SAP_ADAPTER`, with a user and password. The adapter already
  supports that; the configuration doesn't yet.
