# ewm-pulse

A warehouse operations dashboard built on SAP EWM OData APIs. It is public, open source and not
affiliated with SAP SE.

Work is split into phases. The [README roadmap](README.md#roadmap) shows the current one. Do only the
phase you were asked for, then stop for review.

## Layout

| Path                 | Contents                                                             |
| -------------------- | -------------------------------------------------------------------- |
| `apps/api`           | NestJS 11 + Fastify, Prisma, PostgreSQL, Redis; BullMQ later         |
| `apps/web`           | Planned: React + Vite, TanStack Query, Tailwind, shadcn/ui, Recharts |
| `packages/config`    | Shared tsconfig, ESLint and Prettier configuration                   |
| `packages/contracts` | API types generated from OpenAPI; never edited by hand               |
| `docs/`              | `architecture.md` and decision records in `decisions/`               |
| `.claude/skills/`    | Step-by-step instructions for common tasks; see below                |

Read `docs/architecture.md` before adding a feature or changing how parts connect.

Use the matching skill for these tasks:

- [new-feature](.claude/skills/new-feature/SKILL.md): a new feature folder in the API
- [new-endpoint](.claude/skills/new-endpoint/SKILL.md): any new or changed route
- [prisma-model](.claude/skills/prisma-model/SKILL.md): any database schema change

## Commands

Requires Node 24. Use pnpm, never npm or yarn.

| Command                       | Purpose                                                        |
| ----------------------------- | -------------------------------------------------------------- |
| `pnpm install`                | Install dependencies and set up Git hooks                      |
| `docker compose up -d --wait` | Start PostgreSQL (port 5433) and Redis                         |
| `pnpm --filter api db:deploy` | Apply migrations                                               |
| `pnpm --filter api dev`       | Run the API with reload; docs at `/docs`                       |
| `pnpm --filter api openapi`   | Write `apps/api/openapi.json`                                  |
| `pnpm check`                  | Format check, lint, type check and tests; run before finishing |
| `pnpm build`                  | Build every package                                            |
| `pnpm lint:fix`               | Lint and fix what can be fixed                                 |
| `pnpm format`                 | Format every file                                              |

Tests need no database or Redis. Add new checks to `pnpm check`, and update this table.

## Backend layering

Each feature is one folder: `controller`, `dto`, `application`, `domain`, `ports`, `persistence`,
`adapters`, `__tests__`. `apps/api/src/health` is the example to copy.

- Controllers receive, delegate and return. They hold no business rules.
- One use case per file in `application`.
- `domain` is plain TypeScript: no NestJS, no Prisma.
- `application` depends only on `domain`, `ports` and, from `shared`, errors and `TransactionRunner`.
- Ports are abstract classes and serve as their own injection tokens.
- `persistence` and `adapters` implement ports; the feature's module connects them.
- Import another feature only from its `index.ts`. `src/shared` never imports a feature. ESLint enforces
  both.

## API conventions

- Routes are served under `/api/v1` without asking for it. Only infrastructure routes, such as health,
  opt out with `version: VERSION_NEUTRAL`. Don't write the prefix in a controller.
- Controllers return `ok()`, `created()` or `paginated()` from `shared/http/envelope`.
- Expected failures are thrown with `Errors.*` from `shared/errors/errors`, never as an
  `HttpException`. `diagnostics` and `cause` are logged; everything else reaches the client.
- Route parameters called `id` or `<something>Id` must be UUIDs; the global pipe checks them. Name
  identifiers from other systems differently, such as `warehouseCode`.
- Repositories use `DatabaseContext`. Use cases write records that belong together inside
  `TransactionRunner.run`.
- Settings come from `AppConfig`. Only `shared/config`, `main.ts` and `prisma.config.ts` may read
  `process.env`.
- Log with Nest's `Logger`. Never log a query string, a request body or a secret.

## SAP rule

All SAP access goes through `SapEwmPort`. Nothing outside its adapters may know about OData, SAP field
names or SAP credentials.

- The mock adapter is the default and must always work without SAP access.
- SAP is called only from background sync jobs, never while serving a dashboard request.

## Code rules

- Files stay under 400 lines of code. Split a file rather than disabling the rule.
- Fix type and lint errors. Don't hide them with `any`, casts or disable comments.
- Add a dependency only in the change that first uses it.
- No i18n. Authentication comes later as a global guard; don't add it until asked.

## Secrets and data

- Never commit secrets. Real values go in `.env`, which is ignored.
- Never read or print the contents of `.env` files, other than `.env.example`.
- When you add a variable, add it to `.env.example`. Only defaults for local development may have a
  value there.
- Use synthetic data only. No real warehouse data, customer names or company-specific details.

## Git workflow

- `main` is the only branch. Commit to it directly; don't create feature branches.
- Make small commits, one logical change each, using Conventional Commits.
- Don't push or add a remote unless asked.
- Never skip the Git hooks with `--no-verify`.
- No Co-authored-by trailers or other AI attribution in commit messages or pull requests.
