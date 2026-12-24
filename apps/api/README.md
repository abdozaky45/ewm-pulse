# apps/api

The backend: NestJS 11 on Fastify, with Prisma, PostgreSQL and Redis.

It will read warehouse data from SAP EWM through a port, store it, compute KPIs and serve them to the
web app over REST. For now it has the foundation every feature builds on, and one feature: health.

| Route               | Purpose                                                         |
| ------------------- | --------------------------------------------------------------- |
| `GET /health/live`  | The process is running                                          |
| `GET /health/ready` | PostgreSQL and Redis answer; 503 and what is down if not        |
| `GET /docs`         | Swagger UI, and the document at `/docs-json`; not in production |

Business routes are served under `/api/v1`. Health and docs are not, because their addresses should not
change with the API version.

To run it, follow [Getting started](../../README.md#getting-started).

## Scripts

Run these from the repository root as `pnpm --filter api <script>`.

| Script                                   | Purpose                                                 |
| ---------------------------------------- | ------------------------------------------------------- |
| `dev`                                    | Run with reload and readable logs                       |
| `build`, `start`                         | Build to `dist/`, and run the result with JSON logs     |
| `test`                                   | Unit tests, and routes through `inject`; no Docker      |
| `test:integration`                       | Tests against a real PostgreSQL and Redis; needs Docker |
| `lint`, `typecheck`                      | Check this package only                                 |
| `db:deploy`                              | Apply the committed migrations                          |
| `db:migrate --create-only --name <name>` | Create a migration after a schema change                |
| `db:check`                               | Fail if the migrations don't produce the schema         |
| `db:generate`                            | Regenerate the Prisma client; also runs on install      |
| `openapi`                                | Write `openapi.json`; not committed                     |

## Layout

```
prisma/
├── schema/         one file per model
└── migrations/
src/
├── main.ts         starts the server
├── create-app.ts   builds the app; shared by the server, scripts and tests
├── app.module.ts   lists the features
├── health/         the reference example for a feature
└── shared/         config, database, redis, logging, errors, http, openapi
test/               routes of the whole app, using Fastify's inject
└── integration/    the same against a real PostgreSQL and Redis
```

See [docs/architecture.md](../../docs/architecture.md) for the layering rules.
