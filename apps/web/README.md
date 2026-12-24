# apps/web

The dashboard: React 19 and Vite, with TanStack Query, Tailwind 4, shadcn/ui, Recharts and
react-hook-form with zod.

It talks only to `apps/api`, never to SAP. For now it has the foundation every page builds on, five
empty pages, and two panels on the Sync page: System status, the example to copy, and SAP connection.

To run it, follow [Getting started](../../README.md#getting-started).

## Scripts

Run these from the repository root as `pnpm --filter web <script>`.

| Script              | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `dev`               | Run with reload; `pnpm dev` starts everything |
| `build`, `preview`  | Build to `dist/`, and serve the result        |
| `test`              | Unit and component tests; no API needed       |
| `lint`, `typecheck` | Check this package only                       |

## Environment

Both apps read the `.env` in the repository root. The values are checked in `vite.env.ts`.

| Variable               | Purpose                                                                        |
| ---------------------- | ------------------------------------------------------------------------------ |
| `VITE_API_URL`         | Where the browser finds the API; `/`, the default, means the page's own origin |
| `API_HOST`, `API_PORT` | Where the dev server forwards `/api` and `/health`                             |

## Adding to it

- A page: [new-page](../../.claude/skills/new-page/SKILL.md)
- A call to the API: [new-query-hook](../../.claude/skills/new-query-hook/SKILL.md)
- A chart: [new-chart](../../.claude/skills/new-chart/SKILL.md). `/dev/charts` shows what exists, in
  development only.
- A shadcn/ui component: run `pnpm dlx shadcn add <name>` in this folder. It lands in `src/shared/ui`.
  Replace colours that are not tokens, such as `text-white`; ESLint points them out.

[docs/architecture.md](../../docs/architecture.md#frontend-layout) describes the folders and the rules
between them.
