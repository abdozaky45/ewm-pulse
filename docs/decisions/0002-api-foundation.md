# 2. API foundation

- Status: accepted
- Date: 2026-12-24

## Context

Phase 2 sets up what every API feature will build on. Several choices are hard to change once features
depend on them, and some of the newest major versions do not fit together yet.

## Decision

- **NestJS 11, compiled to CommonJS**, the module format NestJS 11 itself uses.
- **Prisma 7.10.1, pinned.** The client, adapter and CLI must have the same version.
- **PostgreSQL 18 and ioredis.** BullMQ, which arrives with sync, supports ioredis.
- **zod for the environment, class-validator for requests.** Nest's validation pipe and OpenAPI
  support are built around class-validator.
- **Validation failures are 400**, whether in a body, a query or an ID.
- **Transactions through `AsyncLocalStorage`.** Use cases call a `TransactionRunner` port and
  repositories join by themselves, so no Prisma type passes through the application layer.
- **Business routes live under `/api/v1`,** through Nest's URI versioning with version 1 as the
  default. Health routes are version-neutral, so infrastructure can rely on their address.
- **PostgreSQL and Redis are not needed to start.** Readiness reports them instead.

## Alternatives considered

- **NestJS 12.** Deferred: it is ESM-only, and the plan is based on 11.
- **Prisma 8.** Deferred: there is no matching `@prisma/client` release yet.
- **PostgreSQL 19.** Deferred until it has had a few patch releases.
- **Passing a transaction object to each repository.** Rejected: every port would have to mention it,
  and forgetting it once would silently write outside the transaction.
- **`setGlobalPrefix('api/v1')`.** Rejected: Nest then runs middleware only for prefixed routes, so
  requests to any other path were missing from the logs. Versioning also allows a `/api/v2` route
  beside its first version.
- **`@nestjs/config` and `@nestjs/terminus`.** Not needed: a validated class and two small probes
  do the same with fewer dependencies.

## Consequences

- Repositories must use `DatabaseContext`. `PrismaService` is not exported, so nothing else is
  available to them.
- A route parameter ending in `Id` always means one of our UUIDs, so identifiers from SAP need other
  names.
- Jest needs Node's `--experimental-vm-modules` flag, because a dependency of Fastify's middleware
  support is ESM-only.
