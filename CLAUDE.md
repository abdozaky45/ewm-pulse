# ewm-pulse

A warehouse operations dashboard built on SAP EWM OData APIs. Public, open source, not affiliated with SAP SE.

Work is split into phases, listed in the [README roadmap](README.md#roadmap). Do only the phase you were asked for,
then stop for review. In the README it stays "In progress" until the user approves it.

## Layout

| Path                 | Contents                                                         |
| -------------------- | ---------------------------------------------------------------- |
| `apps/api`           | NestJS 11 + Fastify, Prisma, PostgreSQL, Redis, BullMQ           |
| `apps/web`           | React 19 + Vite, TanStack Query, Tailwind 4, shadcn/ui, Recharts |
| `apps/sap-mock`      | Stand-in for the SAP EWM APIs, with invented data                |
| `packages/config`    | Shared tsconfig, ESLint and Prettier configuration               |
| `packages/contracts` | API types generated from OpenAPI; never edited by hand           |
| `demo`               | `pnpm demo`: everything with the mock, in a database of its own  |
| `e2e`                | Playwright tests, and the script for the README's screenshots    |
| `docs/`              | `architecture.md`, `kpis.md`, `decisions/`, `sap/`               |

Read `docs/architecture.md` before adding a feature or changing how parts connect.

Use the matching skill in `.claude/skills/`: `new-feature` (a feature folder in the API), `new-endpoint` (any new or
changed route), `prisma-model` (any schema change), `ewm-adapter` (anything read from SAP), `sync-entity` (anything
of it that we store), `new-kpi` (any number calculated from it), `new-page`, `dashboard-card` (a number,
chart or table on a page), `new-chart` (how it is drawn) or `new-query-hook` (any other call of an endpoint).

## Commands (Node 24; pnpm, never npm or yarn)

| Command                        | Purpose                                                               |
| ------------------------------ | --------------------------------------------------------------------- |
| `docker compose up -d --wait`  | Start PostgreSQL (port 5433) and Redis                                |
| `pnpm --filter api db:deploy`  | Apply migrations                                                      |
| `pnpm dev`                     | Run the SAP mock (3110), the API (3100, docs at `/docs`), the web app |
| `pnpm demo`                    | The built apps with a lively mock (4180); empties only its own data   |
| `pnpm contracts:generate`      | Regenerate the API types; run after changing a route or DTO           |
| `pnpm check`                   | Format check, lint, type check and unit tests; run before finishing   |
| `pnpm test:integration`        | API against a real PostgreSQL and Redis; starts its own containers    |
| `pnpm test:e2e`                | Build, then test in Chromium; needs `.env` and the services running   |
| `pnpm test:sandbox`            | Ask the real SAP sandbox; needs a key, never runs in CI               |
| `pnpm test:performance`        | Measure the KPIs; run it alone, never runs in CI                      |
| `pnpm lint:fix`, `pnpm format` | Fix lint errors, format every file                                    |

## Tests and CI

- Unit tests sit next to the code and need no services. Most tests belong here. Integration tests
  (`apps/api/test/integration`, `*.integration.ts`) cover every repository. Keep e2e tests few.
- `.github/workflows/ci.yml` runs one job per check. It fails when generated types or migrations are out of date.
- Add a new check as a script first, then to CI. Pin actions to a commit. Renaming a job changes `docs/publishing.md`.

## Backend layering

Each feature is one folder: `controller`, `dto`, `application`, `domain`, `ports`, `persistence`,
`adapters`, `__tests__`. `src/health` is the example to copy, and `src/sync` the one with data and jobs.

- Controllers receive, delegate and return. They hold no business rules. One use case per file in `application`.
- `domain` is plain TypeScript: no NestJS, no Prisma.
- `application` depends only on `domain`, `ports` and, from `shared`, errors, `TransactionRunner`, `Clock`, `AppConfig`.
  Like `domain`, it may use `shared/time`: days and hours come from there, never from `setHours`.
- Ports are abstract classes and their own injection tokens. `persistence` and `adapters` implement them, and the
  feature's module connects them.
- Import another feature only from its `index.ts`. `src/shared` never imports a feature.

## API conventions

- Routes are served under `/api/v1` by themselves: don't write the prefix. Health opts out with `VERSION_NEUTRAL`.
- Controllers return `ok()`, `created()` or `paginated()` from `shared/http/envelope`.
- Expected failures are thrown with `Errors.*` from `shared/errors/errors`, never as an `HttpException`. Only
  `diagnostics` and `cause` stay in the log.
- Route parameters called `id` or `<something>Id` must be UUIDs. Name others differently, such as `warehouseCode`.
- Repositories use `DatabaseContext`. Use cases group writes with `TransactionRunner.run`. Settings come from
  `AppConfig`, never straight from `process.env`.
- Log with Nest's `Logger`. Never log a query string, a request body or a secret.

## Web conventions

`apps/web/src` has `app` (providers, router, layout, error boundaries), `features/<domain>` and
`shared`. `features/warehouse-tasks` is the example to copy. ESLint enforces most of these.

- A feature is imported only through its `index.ts`. Features and `shared` never import from `app`,
  and `shared` never imports a feature.
- Requests go through `shared/api/client`, in one TanStack Query hook per endpoint. Their types come from
  `@ewm-pulse/contracts`, never written by hand.
- A failed query is shown inline, a failed mutation as a toast by `app/providers/query-client.ts`, or by its form.
- Colours come from `app/styles/tokens.css`, charts from `shared/charts`, and forms from `shared/ui/form` (zod).
- No Redux and no global client store. Server state lives in TanStack Query, and what the user looks at in the
  address: `useFilters` for the warehouse and the range, `useSearchParam` for a choice on one page.
- Every card is a `DataCard`, a chart card or a `KpiTile`, which handle all of its states, from loading to stale.
- Write numbers and dates only with `shared/lib/format`, in the `timeZone` of the answer, which every time names.
- Every text comes from `t()` in `shared/i18n`, in English **and** Arabic, also for a new error code of the API.
  Classes are logical (`ms-2`, `text-start`), never `ml-2` or `text-left`.

## SAP rules

- All SAP access goes through `SapEwmPort`. Only `apps/api/src/ewm/adapters` knows OData, SAP fields or keys.
- Never guess a field or a code. Prove it from SAP's documentation, or mark it as unverified in the primer.
- The mock is the default. It must work without SAP access, and answer only what SAP would.
- Only background jobs call SAP, never a request, except `/sap/status`.
- The adapter never sends more than two requests at once. Only a full sync may mark records as deleted.

## KPI rules

- `docs/kpis.md` defines every number. Change the definition first, then the golden test, then the code.
- KPIs read only PostgreSQL, add up in SQL, and go through `KpiAnswers`, which adds `asOf`, `stale` and the cache.

## Code rules

- Files stay under 400 lines of code. Split them; don't disable the rule.
- Fix type and lint errors. Don't hide them with `any`, casts or disable comments.
- Add a dependency only in the change that first uses it. No authentication until asked.

## Secrets and data

- Never commit secrets. Real values go in `.env`, which is ignored; never read or print it. Add new variables to
  `.env.example`, with a value only if it is a default for local development.
- Use synthetic data only. No real warehouse data, customer names or company-specific details.

## Git workflow

- `main` is the only branch. Commit to it directly, in small Conventional Commits, one logical change each.
- Don't push or add a remote unless asked. Never skip the Git hooks with `--no-verify`. No Co-authored-by trailers or
  other AI attribution in commit messages or pull requests.
