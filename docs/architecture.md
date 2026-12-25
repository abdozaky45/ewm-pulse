# Architecture

ewm-pulse is a warehouse operations dashboard built on SAP EWM OData APIs. The API copies SAP EWM data into its
database in the background and calculates KPIs from it. The web app shows them, and how the sync is going. The
[roadmap](../README.md#roadmap) shows which phase delivered each part.

## Overview

```
  SAP EWM (OData)
        │
        │  fetched in the background, never during a dashboard request
        ▼
┌─ apps/api ──────────────────────────────────────────────────────┐
│                                                                 │
│   adapter ───► sync ───► db ───► kpis ──► REST                  │
│   SapEwmPort   BullMQ    Postgres                               │
│                                                                 │
└────────────────────────────────────────────────────┬────────────┘
                                                     │  JSON
                                                     ▼
                                                  apps/web
```

## Workspace

A monorepo using pnpm workspaces.

| Path                 | Contents                                                                          |
| -------------------- | --------------------------------------------------------------------------------- |
| `apps/api`           | NestJS 11 on Fastify, Prisma, PostgreSQL, Redis, BullMQ                           |
| `apps/web`           | React, Vite, TanStack Query, Tailwind, shadcn/ui, Recharts, react-hook-form + zod |
| `apps/sap-mock`      | A local stand-in for the SAP EWM APIs, with invented data                         |
| `packages/config`    | Shared tsconfig, ESLint and Prettier configuration                                |
| `packages/contracts` | API types generated from OpenAPI                                                  |
| `demo`               | `pnpm demo`: starts everything with the mock, in a database of its own            |
| `e2e`                | Playwright tests of the whole application, and the pictures for the README        |

## Backend layout

Each feature owns one folder under `apps/api/src/`, one level deep:

```
<feature>/
├── controller/    HTTP only: receive, delegate, return
├── dto/           request and response shapes, with validation
├── application/   use cases, one per file
├── domain/        business rules in plain TypeScript
├── ports/         abstract classes, used as dependency injection tokens
├── persistence/   Prisma implementations of the ports
├── adapters/      other port implementations: SAP, queues, HTTP clients
├── __tests__/
└── index.ts       what other features may import
```

Create a folder only when it has a file to hold. `apps/api/src/health` is the reference example, and
`apps/api/src/sync` the one with data and background jobs. When a folder has many files, group them by task, as
`apps/api/src/ewm/adapters` does.

`src/shared` holds what every feature builds on: configuration, database, Redis, logging, errors, HTTP
behaviour, OpenAPI, and days and hours in a time zone. It knows nothing about any feature.

### Dependency rules

- `domain` imports nothing from the framework, Prisma or the other layers. From `shared`, it may use what is plain
  TypeScript, too: errors and `shared/time`.
- `application` depends on `domain`, `ports` and, from `shared`, errors, `shared/time`, `TransactionRunner`, `Clock`
  and `AppConfig`. It never imports `persistence`, `adapters` or `controller`.
- `persistence` and `adapters` implement `ports`. Only the feature's module connects the two.
- A feature imports another feature only from its `index.ts`, never from the files inside it.
- `shared` never imports from a feature.

ESLint enforces the last two (`packages/config/eslint.boundaries.js`). The others are checked in review.

Because a port is an abstract class, it exists at runtime and can be its own injection token:

```ts
export abstract class ExampleRepository {
  abstract findById(id: string): Promise<Example | null>;
}

// example.module.ts
providers: [{ provide: ExampleRepository, useClass: PrismaExampleRepository }];
```

## Frontend layout

```
apps/web/src/
├── app/            puts the app together: providers, router, layout, error boundaries, styles
├── features/       one folder per domain
│   └── <domain>/
│       ├── api/          query keys, and one hook per endpoint
│       ├── components/
│       ├── pages/
│       ├── types/
│       └── index.ts      what the rest of the app may import
├── shared/         knows no feature
│   ├── ui/         shadcn/ui components, and ours for errors, empty states and forms
│   ├── api/        the API client and its error type
│   ├── charts/     chart cards and the KPI tile
│   ├── i18n/       the texts in English and Arabic, and the function that finds them
│   ├── hooks/
│   └── lib/
└── test/           helpers for tests
```

As in the API, a folder exists only when it has a file to hold. `features/warehouse-tasks` is the
reference example.

- `app` imports features, features import `shared`, and never the other way round. A feature imports
  another one only from its `index.ts`. ESLint enforces this.
- Each page is loaded when it is first opened, and has its own error boundary.
- Types of requests and responses are generated: `apps/api` → OpenAPI → `packages/contracts` →
  `apps/web`. The generated file is committed, so the web app builds without the API.

### Data and errors in the web app

- One client (`shared/api/client.ts`) sends every request. It returns what is inside the envelope and
  throws an `ApiError` for everything that goes wrong, including a network failure.
- TanStack Query holds all server state. There is no other global store.
- A failed query is shown where its data would be, with a way to try again. A failed mutation is shown
  as a toast by the mutation cache, so it can never appear twice. A form shows problems at their
  fields instead, and the toast then has only the ones without a field, if any.
- Colours are CSS variables with a value per theme. ESLint rejects raw colour values in components.

### Languages

- **Every text comes from `t()`** (`shared/i18n`), which reads it from the message files in `messages/en` and
  `messages/ar`. The type of the Arabic ones demands every key of the English ones. Call it only while rendering.
- **The language is an attribute of `<html>`:** `lang` and `dir`, set by a script in `index.html` before the first paint
  and by the switch in the header. The choice is in `localStorage`; without one, the language of the browser decides.
- **The layout follows the direction by itself,** because all spacing and alignment is logical (`ms-*`, `text-start`).
  ESLint rejects `ml-*` and `text-left`, as it rejects text without `t()`.
- **Drawings of charts always run from left to right** (`shared/charts/plot.tsx`). What is around them follows the page.
- **Problems are translated by their code.** `describe-error.ts` finds the text for a code of the API, and falls back to
  its message.

[Decision 9](decisions/0009-languages.md) gives the reasons.

### The dashboard

```
address ──► useFilters() ──► page ──► card ──► hook ──► GET /api/v1/kpis/…
  ▲                                    │
  └── header: warehouse, date range    └──► DataCard: loading, empty, error, "As of …", "Stale"
```

| Page            | Address            | Shows                                                                           |
| --------------- | ------------------ | ------------------------------------------------------------------------------- |
| Overview        | `/`                | Eight numbers, throughput of a week, open tasks by age, deliveries by due date  |
| Warehouse Tasks | `/warehouse-tasks` | Throughput per hour or day, open tasks by age, median and p90 of the cycle time |
| Stock & Bins    | `/stock`           | Bins in use, in total and per storage type, stock over time, top products       |
| Deliveries      | `/deliveries`      | Open and overdue, by status, by due date and by how late                        |
| Sync            | `/sync`            | How recent each kind of data is, the runs, and whether SAP answers              |

- **`features/filters` owns the address.** It reads and writes the warehouse and the range, and turns the range into
  what the API takes. A page reads them once and passes them on to its cards.
- **Every card is a `DataCard`,** a chart card or a `KpiTile`. They take the result of a query as it is, and handle all
  of its states. Each answer brings `asOf`, `stale` and `timeZone`, which they show or use.
- **`LIVE_DATA`** (`shared/api/live-data.ts`) makes a query ask again every minute and on focus, but not in a hidden tab.
- **Numbers, durations and dates** are written only by `shared/lib/format.ts`, in the time zone of the answer. A time
  always names its zone, itself or in the title of its axis or column. The header says it once for the whole page.
- **Charts share their colours and their table.** The colours of task types and of delivery directions are fixed in one
  place per feature. "View as table" shows the rows that the chart draws.

[Decision 8](decisions/0008-dashboard.md) gives the reasons.

## Requests and responses

Business routes are served under `/api/v1`. Health routes stay at `/health/live` and `/health/ready`.

Every route gets this behaviour from `src/shared/http` without asking for it.

```jsonc
// Success. "pagination" is present only for lists.
{ "data": {}, "meta": { "requestId": "…", "timestamp": "…", "pagination": {} } }

// Error. "details" has one entry per problem, for example per invalid field.
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Some values are not valid.",
    "details": [{ "path": "items.0.quantity", "code": "isInt", "message": "…" }]
  },
  "meta": { "requestId": "…", "timestamp": "…" }
}
```

- An expected failure carries a message, code and details for the client, and separate diagnostics and
  cause that are only logged. Any other exception becomes a 500 that explains nothing.
- The request ID is the same in the response body, the `x-request-id` header and the log. A caller can
  supply its own.
- Logs are JSON, one object per line. Secrets are redacted, and query strings, headers and bodies are
  not logged.

## Database

- Repositories reach PostgreSQL through `DatabaseContext`, which gives them the running transaction
  when there is one. Use cases open a transaction through the `TransactionRunner` port, so they don't
  depend on Prisma.
- The API starts even when PostgreSQL or Redis is down, and reconnects by itself. `/health/ready`
  answers 503 until both respond, while `/health/live` only says that the process runs.
- On shutdown, requests in progress finish before the connections close.

## SAP access

All SAP access goes through `SapEwmPort` in `apps/api/src/ewm`, which only reads. No other code knows
about OData, SAP field names or SAP credentials.

```
SapEwmPort ◄── ODataEwmAdapter ──HTTP──► apps/sap-mock    SAP_ADAPTER=mock, the default
                                    └──► SAP sandbox      SAP_ADAPTER=sandbox
```

- **One adapter serves every system.** Only the address and the way to sign in differ, so what works with the
  mock uses the same code with SAP. The mock answers with the same addresses, fields and formats.
- **SAP's answers are translated at the boundary.** Each entity has a schema with SAP's names and a pure
  function that maps it to our own type. A code that we don't know becomes `unknown`.
- **Lists arrive in pages,** fetched only when they are needed. The table in the port says which lists can
  return only what has changed.
- **At most two requests run at a time,** whoever asks. The others wait. SAP's sandbox refuses more than three.
- **Failures** are retried when they may be temporary: no answer, 429 or a 5xx, up to four attempts, with
  growing pauses or as long as SAP asks. Whatever remains becomes an `unavailable` error with a `SAP_…`
  code. What SAP itself said is only logged.
- **The key stays with its server.** Redirects are not followed, and links to a next page are used without
  their host.

[ewm-primer.md](sap/ewm-primer.md) explains the concepts and the APIs, and what is verified.
[Decision 5](decisions/0005-sap-ewm-integration.md) gives the reasons.

## Sync

`apps/api/src/sync` keeps a copy of the SAP data in PostgreSQL, one table for each kind of record.

```
schedule ──► QueuePort ──► SyncEntityUseCase ──► RunSyncUseCase ───► sync_runs, sync_watermarks
POST /trigger  BullMQ       each warehouse        │         ▲
                                                  ▼         │
                                             SapEwmPort   RecordStores ──► the tables
```

1. **A job per entity** arrives at its interval, or by hand. BullMQ runs one at a time for each entity, also when
   there are several APIs, and tries a failed one again.
2. **Fetch** through `SapEwmPort`, page by page: everything, or only what has changed since the watermark.
3. **Store** under SAP's key. A hash of the content decides whether there is anything to write, so running
   the same job twice changes nothing.
4. **Finish** in one transaction: mark what a full sync no longer saw as deleted, add the stock to its
   history, move the watermark, and write the result of the run.
5. **Tidy up:** add up the stock of each finished day, and remove what is too old.

A run that fails writes why, and leaves the watermark where it was. [sync-strategy.md](sap/sync-strategy.md) says
what is read how and when, and [decision 6](decisions/0006-background-sync.md) gives the reasons.

| Route                       | Answers                                                                       |
| --------------------------- | ----------------------------------------------------------------------------- |
| `GET /api/v1/sync/status`   | How each entity is doing: health, last success, last attempt, age and records |
| `GET /api/v1/sync/runs`     | The runs of the last 30 days, with filters and pages                          |
| `POST /api/v1/sync/trigger` | Starts a sync; off in production until there is authentication                |

Dashboard requests read only from our own database and never wait on SAP. If SAP is slow or down,
the dashboard keeps working on the last synced data and shows how old it is.

One route is an exception: `GET /api/v1/sap/status` asks SAP whether it answers, because that is its
subject. It does so at most every ten seconds, and answers 200 when SAP is down.

## KPIs

`apps/api/src/kpis` turns the copy into numbers. It reads only PostgreSQL, and knows neither SAP nor the port.

```
GET /api/v1/kpis/… ──► a use case per KPI ──► KpiAnswers ──► cache in Redis
                              │                    │
                              ▼                    ▼
                  TaskFigures, StorageFigures,   DataVersions, GetFreshnessUseCase
                  DeliveryFigures ──► SQL        from src/sync
```

- **[kpis.md](kpis.md) defines every number:** its formula, its source, and what it can't tell. The code follows it.
- **PostgreSQL adds up,** in typed queries behind ports. No table is ever loaded into Node.
- **`KpiAnswers` does what all KPIs have in common:** it checks the range and the warehouse, asks the cache, and adds
  `asOf` and `stale`, by the same rule as the Sync page.
- **A sync ends the cache.** After every run, `src/sync` gives that kind of data a new version, which is part of the key
  of every answer made from it. After `KPI_CACHE_SECONDS`, an answer ends in any case.
- **Days and hours are those of a time zone:** `TIME_ZONE`, or what the request asks for. `shared/time` knows how
  long they are when the clocks change.

| Route                              | Answers                                                             |
| ---------------------------------- | ------------------------------------------------------------------- |
| `GET /api/v1/kpis/overview`        | How is the warehouse doing right now?                               |
| `GET /api/v1/kpis/throughput`      | How much work gets done, and when?                                  |
| `GET /api/v1/kpis/task-aging`      | Is work lying around, and for how long?                             |
| `GET /api/v1/kpis/cycle-time`      | How long does it take from the need for a movement until it's done? |
| `GET /api/v1/kpis/bin-utilization` | How full is the warehouse?                                          |
| `GET /api/v1/kpis/stock`           | What do we have, where is it, and is it getting more or less?       |
| `GET /api/v1/kpis/deliveries`      | What still has to come in or go out, and what is late?              |

`GET /api/v1/warehouses` (`apps/api/src/warehouses`) lists the warehouses to choose from: those that SAP still has.

[Decision 7](decisions/0007-kpis.md) gives the reasons, and how fast they are.

## Engineering rules

These apply from the phase in which the relevant code first appears.

| Rule                                                                           | Phase |
| ------------------------------------------------------------------------------ | ----- |
| Environment variables are validated at startup; a bad value stops the boot     | 2     |
| IDs in routes must be UUIDs; a bad one is a 400, never a 500                   | 2     |
| Internal error details are logged, never sent to the client                    | 2     |
| Features import each other only through `index.ts`; ESLint enforces it         | 2     |
| Validation errors list every invalid field, not only the first                 | 2     |
| Records that belong together are written in one transaction                    | 2     |
| Error boundaries around the app and around each page                           | 3     |
| One form approach: react-hook-form with zod                                    | 3     |
| The web app's API types are generated, never written by hand                   | 3     |
| A failed query is shown inline; a failed mutation as one toast, from one place | 3     |
| Colours come from design tokens; ESLint rejects raw colour values              | 3     |
| Charts go through shared wrappers with loading, empty and error states         | 3     |
| CI runs every check on each pull request and each push to `main`               | 4     |
| Repositories are tested against a real PostgreSQL, not a mocked client         | 4     |
| CI fails when the generated API types or the migrations are out of date        | 4     |
| CI scans the whole history for secrets                                         | 4     |
| Only the adapters in `apps/api/src/ewm` know SAP's names                       | 5     |
| Facts about SAP have a source, or are marked as not verified                   | 5     |
| The mock's fields and types are compared with those that SAP documents         | 5     |
| An unknown SAP code becomes `unknown`; a missing field is an error             | 5     |
| An SAP key never leaves its server and never appears in a log or an answer     | 5     |
| SAP never gets more than two requests at a time                                | 6     |
| A sync can be repeated at any time without changing the result                 | 6     |
| A watermark moves only together with the success of its run                    | 6     |
| Only a sync that has read everything may mark a record as deleted              | 6     |
| Time comes from `Clock` where a rule depends on it, so that tests can set it   | 6     |
| A KPI is defined in `docs/kpis.md` before it is coded                          | 7     |
| KPIs read only PostgreSQL, and add up in SQL                                   | 7     |
| Every KPI says how recent its data is                                          | 7     |
| Every KPI has a test with exact numbers that were calculated by hand           | 7     |
| What a page shows can be shared as a link                                      | 8     |
| Every card handles loading, empty, error, stale and "not synced yet"           | 8     |
| Every chart can be read as a table                                             | 8     |
| Numbers and dates are formatted in one place, in the time zone of the data     | 8     |
| Every time names its zone                                                      | 8     |
| Every text comes from the message files, in English and in Arabic              | 8     |
| Classes for spacing and alignment are logical, so that they mirror by itself   | 8     |
| Every problem has a code, and the web app a text for it in both languages      | 8     |

All of these are in place. Two more apply everywhere: source files stay under 400 lines of
code, which ESLint enforces, and a dependency is added only in the change that first uses it.

## Tests

| Kind        | Where                                                               | Runs against                       |
| ----------- | ------------------------------------------------------------------- | ---------------------------------- |
| Unit        | `__tests__/` and `test/` in the API, beside the file in the web app | Nothing outside the process        |
| Contract    | `*.contract.spec.ts` in `apps/api/src/ewm`                          | The SAP mock, in the same process  |
| Sandbox     | `*.sandbox.ts` in the API                                           | The SAP sandbox, by hand only      |
| Performance | `*.performance.ts` in the API                                       | As integration tests, by hand only |
| Integration | `apps/api/test/integration/`, and `*.integration.ts` in a feature   | PostgreSQL and Redis in containers |
| e2e         | `e2e/`                                                              | The built apps, in Chromium        |

A test belongs to the first kind that can prove its point. [Decision 4](decisions/0004-ci-and-testing.md)
explains the choices, and [ci.yml](../.github/workflows/ci.yml) shows what runs when.

## Authentication

Authentication comes later. It will be a global guard, so every route is protected unless marked
`@Public()`. Tokens will not be kept in `localStorage` or `sessionStorage`.

## Out of scope

- Turborepo or another build orchestrator, for now
- Writing data back to SAP, for now
