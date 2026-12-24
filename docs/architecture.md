# Architecture

ewm-pulse is a warehouse operations dashboard built on SAP EWM OData APIs. This document describes
the agreed target. Most of it is not built yet; the [roadmap](../README.md#roadmap) shows which phase
delivers each part.

## Overview

```
  SAP EWM (OData)
        │
        │  fetched in the background, never during a dashboard request
        ▼
┌─ apps/api ──────────────────────────────────────────────────────┐
│                                                                 │
│   adapter ───► sync ───► db ───► kpi ───► REST                  │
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
| `packages/config`    | Shared tsconfig, ESLint and Prettier configuration                                |
| `packages/contracts` | API types generated from OpenAPI (placeholder for now)                            |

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
└── __tests__/
```

Create a folder only when it has a file to hold.

### Dependency rules

- `domain` imports nothing from the framework, Prisma or the other layers.
- `application` depends on `domain` and `ports`, never on `persistence`, `adapters` or `controller`.
- `persistence` and `adapters` implement `ports`. Only the feature's module connects the two.
- A feature uses another feature only through what that feature's module exports. It never imports
  its `persistence` or `adapters`.

Because a port is an abstract class, it exists at runtime and can be its own injection token:

```ts
export abstract class ExampleRepository {
  abstract findById(id: string): Promise<Example | null>;
}

// example.module.ts
providers: [{ provide: ExampleRepository, useClass: PrismaExampleRepository }];
```

## SAP access

All SAP access goes through `SapEwmPort`. No other code knows about OData, SAP field names or SAP
credentials.

| Adapter             | Data source                                          | Status            |
| ------------------- | ---------------------------------------------------- | ----------------- |
| `MockEwmAdapter`    | Synthetic data generated locally; the default        | Planned (Phase 5) |
| `SandboxEwmAdapter` | SAP Business Accelerator Hub, which needs an API key | Later             |

`SAP_ADAPTER` selects the adapter. With the mock adapter, anyone can run the whole project without
access to an SAP system.

Adapters translate SAP responses into our own types at the boundary, so a change in an SAP API
affects one adapter and nothing else.

## Sync

Data moves from SAP to the database in background jobs run by BullMQ:

1. **Fetch** records through `SapEwmPort`.
2. **Store** them under a dedupe key, so running the same job twice changes nothing.
3. **Snapshot** the state needed for KPIs and trends.

Dashboard requests read only from our own database and never wait on SAP. If SAP is slow or down,
the dashboard keeps working on the last synced data and shows how old it is.

## Engineering rules

These apply from the phase in which the relevant code first appears.

| Rule                                                                              | Phase |
| --------------------------------------------------------------------------------- | ----- |
| Environment variables are validated at startup; a bad value stops the boot        | 2     |
| Validation errors list every invalid field, not only the first                    | 2     |
| Records that belong together are written in one transaction                       | 2     |
| Error boundaries around the app and each dashboard section                        | 3     |
| One form approach: react-hook-form with zod                                       | 3     |
| CI runs format, lint, type checks, tests and build on every push and pull request | 4     |
| Repositories are tested against a real PostgreSQL, not a mocked client            | 4     |
| Charts go through shared wrappers with loading, empty and error states            | 8     |

Two apply already: source files stay under 400 lines of code, which ESLint enforces, and a dependency
is added only in the change that first uses it.

## Authentication

Authentication comes later. It will be a global guard, so every route is protected unless marked
`@Public()`. Tokens will not be kept in `localStorage` or `sessionStorage`.

## Out of scope

- Internationalisation: the interface is English only
- Turborepo or another build orchestrator, for now
- Writing data back to SAP, for now
