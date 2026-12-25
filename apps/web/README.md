# apps/web

The dashboard: React 19 and Vite, with TanStack Query, Tailwind 4, shadcn/ui, Recharts and
react-hook-form with zod.

It talks only to `apps/api`, never to SAP. It has five pages: Overview, Warehouse Tasks, Stock & Bins, Deliveries
and Sync. [docs/architecture.md](../../docs/architecture.md#the-dashboard) says how they work.

| To see               | Run                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------ |
| The dashboard, alive | `pnpm demo` from the root of the repository                                          |
| Your changes at once | `pnpm dev`; see [Getting started](../../README.md#getting-started)                   |
| Every chart and card | `pnpm dev`, then <http://localhost:5173/dev/charts>: all states, in development only |
| The tests            | `pnpm --filter web test`                                                             |

To add a card, follow the [`dashboard-card` skill](../../.claude/skills/dashboard-card/SKILL.md).
