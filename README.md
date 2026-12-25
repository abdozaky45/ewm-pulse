# ewm-pulse

[![CI](https://github.com/abdozaky45/ewm-pulse/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/abdozaky45/ewm-pulse/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A warehouse operations dashboard built on SAP EWM OData APIs. It syncs warehouse data in the
background, turns it into KPIs and shows them on a fast web dashboard, in English and in Arabic.

This is a learning-focused project built to professional standards. It runs on synthetic data by
default, so you don't need access to an SAP system.

![The overview page: eight numbers, the throughput of a week, open tasks by age and deliveries by due date](docs/screenshots/overview-light.png)

> **Status:** All parts work: the sync, the [KPIs](docs/kpis.md) and the pages that show them. Phase 8, the
> dashboard, is in progress until it has been reviewed.

> **Disclaimer:** ewm-pulse is an independent project. It is not affiliated with, endorsed by or
> sponsored by SAP SE. SAP and other SAP product names are trademarks or registered trademarks of
> SAP SE or its affiliates in Germany and other countries.

## See it in two minutes

You need [Node.js 24](https://nodejs.org) with corepack, which comes with it, and
[Docker](https://docs.docker.com/get-started/get-docker/).

```bash
git clone https://github.com/abdozaky45/ewm-pulse.git
cd ewm-pulse
corepack enable
pnpm install
pnpm demo
```

Then open <http://localhost:4180>. Three invented warehouses begin yesterday and catch up within a minute. Until the
demo says so, most numbers look odd. After that, new work appears every few minutes.

- The demo needs no `.env` and no SAP access, and never calls SAP.
- It has a database of its own, `ewm_pulse_demo`, and **begins with an empty one every time**. The data of `pnpm dev`
  stays as it is.
- It uses the ports 4180, 3180 and 3181, so `pnpm dev` can run next to it. `pnpm test:e2e` can't.
- To watch a day pass more slowly, set `SAP_MOCK_TIME_SCALE` for the command, such as `60` for an hour per minute.
- `Ctrl+C` stops it. PostgreSQL and Redis go on; `docker compose down` stops them.
- The stock of the last 30 days is calculated instead of synced, because no sync can see the past.

## What you'll see

| Page                | Shows                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------- |
| **Overview**        | Eight numbers, each leading to more: open and confirmed tasks, bins in use, what is overdue |
| **Warehouse Tasks** | Throughput per hour or day, how old open tasks are, and how long tasks take, all by type    |
| **Stock & Bins**    | How full each storage type is, how the stock develops, and what there is most of            |
| **Deliveries**      | What still has to come in or go out, how far it is, and how late                            |
| **Sync**            | How recent each kind of data is, what the sync has done, and a button to sync now           |

Choose a warehouse and a date range at the top. Both are in the address, so you can send somebody exactly what you see.
Every card says how recent its data is, warns when that is too old, and every chart can be read as a table. All times are
in UTC, unless you [set another time zone](#settings-of-the-sync-and-the-kpis), and always say so.

The button next to the theme switches between **English and Arabic** (العربية), with the whole layout from right to left.
A browser set to Arabic begins in Arabic. Codes, units and digits stay as they are in SAP.

| Page            | Light                                                                            | Dark                                                                           |
| --------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Overview        | ![Overview page, light theme](docs/screenshots/overview-light.png)               | ![Overview page, dark theme](docs/screenshots/overview-dark.png)               |
| Warehouse Tasks | ![Warehouse Tasks page, light theme](docs/screenshots/warehouse-tasks-light.png) | ![Warehouse Tasks page, dark theme](docs/screenshots/warehouse-tasks-dark.png) |
| Stock & Bins    | ![Stock & Bins page, light theme](docs/screenshots/stock-and-bins-light.png)     | ![Stock & Bins page, dark theme](docs/screenshots/stock-and-bins-dark.png)     |
| Deliveries      | ![Deliveries page, light theme](docs/screenshots/deliveries-light.png)           | ![Deliveries page, dark theme](docs/screenshots/deliveries-dark.png)           |
| Sync            | ![Sync page, light theme](docs/screenshots/sync-light.png)                       | ![Sync page, dark theme](docs/screenshots/sync-dark.png)                       |
| In Arabic       | ![Overview page in Arabic, light theme](docs/screenshots/overview-ar-light.png)  | ![Overview page in Arabic, dark theme](docs/screenshots/overview-ar-dark.png)  |

## Architecture

```
SAP EWM ──► apps/api (adapter → sync → db → kpis → REST) ──► apps/web
```

- **SAP sits behind a port.** One OData adapter reads any SAP system. By default that is
  [a local mock](apps/sap-mock) with invented data, which answers like SAP.
- **Sync runs in the background.** The dashboard reads from its own database and never waits on SAP. Most runs
  read only [what has changed](docs/sap/sync-strategy.md).
- **One repository.** The API, web app and shared packages live together in a pnpm workspace.

Read more in [docs/architecture.md](docs/architecture.md) and [docs/decisions](docs/decisions).

## Tech stack

| Area    | Tools                                                                                  |
| ------- | -------------------------------------------------------------------------------------- |
| API     | NestJS 11, Fastify, Prisma, PostgreSQL, Redis, BullMQ                                  |
| Web     | React 19, Vite, TanStack Query, Tailwind 4, shadcn/ui, Recharts, react-hook-form + zod |
| Tooling | Node 24, pnpm, TypeScript, ESLint, Prettier, Husky, commitlint                         |
| Testing | Jest, Vitest, Testcontainers, Playwright, GitHub Actions                               |

## Getting started

To change something, run it in development instead of `pnpm demo`. After the first four commands from
[above](#see-it-in-two-minutes):

```bash
cp .env.example .env

docker compose up -d --wait       # PostgreSQL and Redis
pnpm --filter api db:deploy       # create the tables
pnpm dev                          # start the SAP mock, the API and the web app, reloading on changes
```

Then open:

- <http://localhost:5173> for the web app. Its Sync page should say "Healthy" and "Reachable", and after a few seconds
  "Up to date" for all data. New work appears every few minutes. The stock has no history yet: its chart grows by one
  day every day.
- <http://localhost:5173/dev/charts> for the chart components with sample data, in development only
- <http://localhost:3100/docs> for the API documentation

The API uses port 3100 rather than the usual 3000, so that it doesn't clash with other projects. If port
5173 is taken, Vite uses the next free one and prints it. To move the API, set `API_PORT` in
`.env`; the web app follows. `pnpm --filter api dev` and `pnpm --filter web dev` start one of them.

Business routes are served under `/api/v1`:

| Route                       | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `GET /api/v1/sap/status`    | Which SAP system is in use, and does it answer    |
| `GET /api/v1/sync/status`   | How recent the copy of the data is, for each kind |
| `GET /api/v1/sync/runs`     | What the sync has done, with filters and pages    |
| `POST /api/v1/sync/trigger` | Sync now; off in production by default            |
| `GET /api/v1/warehouses`    | The warehouses that SAP still has                 |
| `GET /api/v1/kpis/overview` | How the warehouse is doing right now              |
| `GET /api/v1/kpis/…`        | Six more KPIs, defined in [kpis.md](docs/kpis.md) |

The defaults in `.env.example` match `docker-compose.yml`, so you don't need to change anything.
PostgreSQL is published on port **5433** instead of the usual 5432, so that it doesn't clash with a
PostgreSQL installed on your machine.

`docker compose down` stops the services and keeps their data; add `--volumes` to delete it.

## Settings of the sync and the KPIs

The sync starts with the API. How often it runs, how much it reads again and how long the history of the stock is
kept can be set in `.env`; [`.env.example`](.env.example) explains each setting. `SYNC_ENABLED=false` turns it off.

Set `TIME_ZONE` to the one of your warehouses. It says when a day begins, for everything that is counted per day, and
when it is night. On Sunday at 2:00, orders, tasks and deliveries are read in full, to notice what SAP has deleted.

Answers for KPIs are kept in Redis until the next sync of their data, but not longer than `KPI_CACHE_SECONDS`.

There is no sign-in yet, so in production nobody can start a sync over the API unless
`SYNC_MANUAL_TRIGGER_ENABLED=true`.

## Update an existing database

After pulling a new version, run `pnpm --filter api db:deploy`. A column that is new stays empty in old rows until SAP is
read in full, which happens by itself on Sunday. To fill it now, start the API and send:

```bash
curl -X POST http://localhost:3100/api/v1/sync/trigger \
  -H 'Content-Type: application/json' -d '{ "entity": "deliveryOrders", "mode": "full" }'
```

This is needed once for databases from before the planned goods issue was added. Until then, their open outbound
deliveries count as "without a due date" and not as overdue.

## Use the SAP sandbox

By default all data comes from [apps/sap-mock](apps/sap-mock) on port 3110, and you need no SAP access. To
read SAP's own test data instead:

1. Sign in to the [SAP Business Accelerator Hub](https://api.sap.com) with an SAP account.
2. Open any API of SAP S/4HANA Cloud Public Edition, choose **Show API Key** and copy the key.
3. Stop `pnpm dev`, and start with an empty database. The data of two systems must not mix: the sync would take
   everything from the first one for deleted. **This deletes all data in the database:**

   ```bash
   docker compose down --volumes
   docker compose up -d --wait
   pnpm --filter api db:deploy
   ```

4. Set these in `.env`, and start `pnpm dev` again:

   ```bash
   SAP_ADAPTER=sandbox
   SAP_BASE_URL=
   SAP_SANDBOX_API_KEY=<your key>
   ```

5. The Sync page now says "SAP sandbox", and all data is there after less than a minute.

To go back, empty the database in the same way and set `SAP_ADAPTER=mock`. The key belongs to you: never commit it.

`pnpm test:sandbox` lists which of the APIs return data and which query options they accept, and then syncs
everything into a database of its own. It doesn't need the steps above, only the key.

ewm-pulse is not affiliated with SAP SE. The sandbox is SAP's service, and SAP's terms apply to your use
of it.

The sandbox offers every API that ewm-pulse reads. The [EWM primer](docs/sap/ewm-primer.md) explains the
APIs and the concepts behind them, and says what is verified and what isn't.

## Tests and checks

| Command                 | What it does                                                                | Needs                              |
| ----------------------- | --------------------------------------------------------------------------- | ---------------------------------- |
| `pnpm check`            | Format check, lint, type check and unit tests; run it before every push     | Nothing                            |
| `pnpm test`             | Unit tests of every app, and the SAP adapter against the mock               | Nothing                            |
| `pnpm test:coverage`    | The same, with a report in `coverage/` of each app                          | Nothing                            |
| `pnpm test:integration` | The API against a real PostgreSQL and Redis, in containers it starts itself | Docker                             |
| `pnpm test:e2e`         | Builds the apps and opens them in Chromium                                  | `.env`, and the services running   |
| `pnpm test:sandbox`     | Reads the SAP sandbox, and syncs it into a container                        | Docker and a key, or it is skipped |
| `pnpm test:performance` | Measures each KPI on all data of the mock; run it with nothing else running | Docker                             |

Before the first e2e run, download the browser with `pnpm --filter e2e browser`.

[CI](.github/workflows/ci.yml) runs all of this, except the last two, for every pull request and every
push to `main`. It also checks that the generated API types and the migrations are up to date, builds the
API's Docker image, and looks for secrets in the whole history.

## Roadmap

| Phase | Goal                   | Status      |
| ----- | ---------------------- | ----------- |
| 1     | Foundation             | Done        |
| 2     | API skeleton           | Done        |
| 3     | Web skeleton           | Done        |
| 4     | CI                     | Done        |
| 5     | EWM port + mock server | Done        |
| 6     | Sync                   | Done        |
| 7     | KPIs                   | Done        |
| 8     | Dashboard              | In progress |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, follow
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Abdulrahman Zaki

The Arabic pages use [IBM Plex Sans Arabic](https://github.com/IBM/plex), under the
[SIL Open Font License 1.1](https://openfontlicense.org). It comes as a package and is not part of this repository.
