# 1. Monorepo and stack

- Status: accepted
- Date: 2026-12-24

## Context

ewm-pulse needs a backend that syncs warehouse data from SAP EWM and a web dashboard that displays
it. The two share API types and tooling rules and change together. The project is public and
learning-focused, so a newcomer should be able to clone one repository and run everything without
access to an SAP system.

## Decision

- **One repository with pnpm workspaces.** Apps live in `apps/`, shared code in `packages/`.
- **API:** NestJS 11 on Fastify, Prisma, PostgreSQL, Redis and BullMQ.
- **Web:** React and Vite, TanStack Query, Tailwind, shadcn/ui, Recharts, react-hook-form and zod.
- **SAP behind a port.** `SapEwmPort` has a mock adapter by default. ([Decision 5](0005-sap-ewm-integration.md)
  replaced it with a mock server.)
- **Toolchain:** Node 24 LTS, pnpm pinned through corepack, TypeScript 6.0.

## Alternatives considered

- **Two repositories.** Rejected: every API change would need two coordinated changes, and shared
  types would drift.
- **Turborepo or Nx.** Deferred: with two apps, plain pnpm scripts are enough. Revisit when builds or
  CI become slow.
- **Calling SAP directly from dashboard requests.** Rejected: page speed and availability would
  depend on SAP, and there would be no history for trends.
- **TypeScript 7.** Deferred: typescript-eslint, which provides our type-checked lint rules, supports
  versions below 6.1 today.

## Consequences

- API and web changes can land in a single commit, checked by the same tooling.
- Contributors need PostgreSQL and Redis locally, but no SAP account.
- Dashboard data is as fresh as the last sync, so the UI must show when that was.
- TypeScript stays on 6.0 until typescript-eslint supports a newer version.
