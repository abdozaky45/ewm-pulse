# ewm-pulse

A warehouse operations dashboard built on SAP EWM OData APIs. It is public, open source and not
affiliated with SAP SE.

Work is split into phases. The [README roadmap](README.md#roadmap) shows the current one. Do only the
phase you were asked for, then stop for review.

## Layout

| Path                 | Contents                                                    |
| -------------------- | ----------------------------------------------------------- |
| `apps/api`           | NestJS 11 + Fastify, Prisma, PostgreSQL, Redis, BullMQ      |
| `apps/web`           | React + Vite, TanStack Query, Tailwind, shadcn/ui, Recharts |
| `packages/config`    | Shared tsconfig, ESLint and Prettier configuration          |
| `packages/contracts` | API types generated from OpenAPI; never edited by hand      |
| `docs/`              | `architecture.md` and decision records in `decisions/`      |
| `.claude/skills/`    | Project skills; empty for now, to be added in later phases  |

Read `docs/architecture.md` before adding a feature or changing how parts connect.

## Commands

Requires Node 24. Use pnpm, never npm or yarn.

| Command         | Purpose                                     |
| --------------- | ------------------------------------------- |
| `pnpm install`  | Install dependencies and set up Git hooks   |
| `pnpm check`    | Format check and lint; run before finishing |
| `pnpm lint:fix` | Lint and fix what can be fixed              |
| `pnpm format`   | Format every file                           |

Add new checks, such as type checks and tests, to `pnpm check` when they exist, and update this table.

## Backend layering

Each feature is one folder: `controller`, `dto`, `application`, `domain`, `ports`, `persistence`,
`adapters`, `__tests__`.

- Controllers receive, delegate and return. They hold no business rules.
- One use case per file in `application`.
- `domain` is plain TypeScript: no NestJS, no Prisma.
- `application` depends on `domain` and `ports` only.
- Ports are abstract classes and serve as their own injection tokens.
- `persistence` and `adapters` implement ports; the feature's module connects them.
- Use another feature only through what its module exports.
- Write records that belong together in one transaction.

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
- When you add a variable, add its name to `.env.example` without a real value.
- Use synthetic data only. No real warehouse data, customer names or company-specific details.

## Git workflow

- `main` is the only branch. Commit to it directly; don't create feature branches.
- Make small commits, one logical change each, using Conventional Commits.
- Don't push or add a remote unless asked.
- Never skip the Git hooks with `--no-verify`.
- No Co-authored-by or AI attribution trailers in commit messages.
