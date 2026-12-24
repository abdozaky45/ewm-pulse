# ewm-pulse

A warehouse operations dashboard built on SAP EWM OData APIs. It syncs warehouse data in the
background, turns it into KPIs and shows them on a fast web dashboard.

This is a learning-focused project built to professional standards. It runs on synthetic data by
default, so you don't need access to an SAP system.

> **Status:** Phase 1, Foundation. The tooling and documentation are in place. There is no
> application to run yet.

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

| Area    | Planned tools                                                                     |
| ------- | --------------------------------------------------------------------------------- |
| API     | NestJS 11, Fastify, Prisma, PostgreSQL, Redis, BullMQ                             |
| Web     | React, Vite, TanStack Query, Tailwind, shadcn/ui, Recharts, react-hook-form + zod |
| Tooling | Node 24, pnpm, TypeScript, ESLint, Prettier, Husky, commitlint                    |

## Getting started

You need [Node.js 24](https://nodejs.org) and corepack, which comes with it.

```bash
git clone <repository-url>
cd ewm-pulse
corepack enable
pnpm install
pnpm check
```

`pnpm check` runs the format and lint checks. Steps for the database, API and web app will be added
in the phases that introduce them.

## Roadmap

| Phase | Goal                    | Status      |
| ----- | ----------------------- | ----------- |
| 1     | Foundation              | In progress |
| 2     | API skeleton            | Planned     |
| 3     | Web skeleton            | Planned     |
| 4     | CI                      | Planned     |
| 5     | EWM port + mock adapter | Planned     |
| 6     | Sync                    | Planned     |
| 7     | KPIs                    | Planned     |
| 8     | Dashboard               | Planned     |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, follow
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Abdulrahman Zaki
