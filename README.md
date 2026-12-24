# ewm-pulse

[![CI](https://github.com/abdozaky45/ewm-pulse/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/abdozaky45/ewm-pulse/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A warehouse operations dashboard built on SAP EWM OData APIs. It syncs warehouse data in the
background, turns it into KPIs and shows them on a fast web dashboard.

This is a learning-focused project built to professional standards. It runs on synthetic data by
default, so you don't need access to an SAP system.

> **Status:** Phase 5, reading from SAP EWM. The API and the web app run and talk to each other, and
> every change is checked automatically. There are no warehouse features yet.

> **Disclaimer:** ewm-pulse is an independent project. It is not affiliated with, endorsed by or
> sponsored by SAP SE. SAP and other SAP product names are trademarks or registered trademarks of
> SAP SE or its affiliates in Germany and other countries.

## Architecture

```
SAP EWM ──► apps/api (adapter → sync → db → kpi → REST) ──► apps/web
```

- **SAP sits behind a port.** The default adapter serves synthetic data. An adapter for the SAP
  Business Accelerator Hub sandbox comes later.
- **Sync runs in the background.** The dashboard reads from its own database and never waits on SAP.
- **One repository.** The API, web app and shared packages live together in a pnpm workspace.

Read more in [docs/architecture.md](docs/architecture.md) and [docs/decisions](docs/decisions).

## Tech stack

| Area    | Tools                                                                                  |
| ------- | -------------------------------------------------------------------------------------- |
| API     | NestJS 11, Fastify, Prisma, PostgreSQL, Redis; BullMQ planned                          |
| Web     | React 19, Vite, TanStack Query, Tailwind 4, shadcn/ui, Recharts, react-hook-form + zod |
| Tooling | Node 24, pnpm, TypeScript, ESLint, Prettier, Husky, commitlint                         |
| Testing | Jest, Vitest, Testcontainers, Playwright, GitHub Actions                               |

## Getting started

You need [Node.js 24](https://nodejs.org) with corepack, which comes with it, and
[Docker](https://docs.docker.com/get-started/get-docker/) for PostgreSQL and Redis.

```bash
git clone https://github.com/abdozaky45/ewm-pulse.git
cd ewm-pulse
corepack enable
pnpm install
cp .env.example .env

docker compose up -d --wait       # PostgreSQL and Redis
pnpm --filter api db:deploy       # create the tables
pnpm dev                          # start the API and the web app, reloading on changes
```

Then open:

- <http://localhost:5173/sync> for the web app. The System status panel should say "Healthy".
- <http://localhost:5173/dev/charts> for the chart components with sample data, in development only
- <http://localhost:3100/docs> for the API documentation

The API uses port 3100 rather than the usual 3000, so that it doesn't clash with other projects. If port
5173 is taken, Vite uses the next free one and prints it. To move the API, set `API_PORT` in
`.env`; the web app follows. `pnpm --filter api dev` and `pnpm --filter web dev` start one of them.

Business routes are served under `/api/v1`. There are none yet.

The defaults in `.env.example` match `docker-compose.yml`, so you don't need to change anything.
PostgreSQL is published on port **5433** instead of the usual 5432, so that it doesn't clash with a
PostgreSQL installed on your machine.

`docker compose down` stops the services and keeps their data; add `--volumes` to delete it.

## Tests and checks

| Command                 | What it does                                                                | Needs                            |
| ----------------------- | --------------------------------------------------------------------------- | -------------------------------- |
| `pnpm check`            | Format check, lint, type check and unit tests; run it before every push     | Nothing                          |
| `pnpm test`             | Unit tests of the API and the web app                                       | Nothing                          |
| `pnpm test:coverage`    | The same, with a report in `coverage/` of each app                          | Nothing                          |
| `pnpm test:integration` | The API against a real PostgreSQL and Redis, in containers it starts itself | Docker                           |
| `pnpm test:e2e`         | Builds both apps and opens them in Chromium                                 | `.env`, and the services running |

Before the first e2e run, download the browser with `pnpm --filter e2e browser`.

[CI](.github/workflows/ci.yml) runs all of this for every pull request and every push to `main`. It also
checks that the generated API types and the migrations are up to date, builds the API's Docker image, and
looks for secrets in the whole history.

## Roadmap

| Phase | Goal                   | Status      |
| ----- | ---------------------- | ----------- |
| 1     | Foundation             | Done        |
| 2     | API skeleton           | Done        |
| 3     | Web skeleton           | Done        |
| 4     | CI                     | Done        |
| 5     | EWM port + mock server | In progress |
| 6     | Sync                   | Planned     |
| 7     | KPIs                   | Planned     |
| 8     | Dashboard              | Planned     |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, follow
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Abdulrahman Zaki
