# 4. CI and testing

- Status: accepted
- Date: 2026-12-24

## Context

Until now the checks ran only when someone remembered to run them, and no test touched a real database or a
browser. A mocked database client can't show that a transaction rolls back or that a migration is missing.

## Decision

- **Three kinds of tests, each with its own command.**
  - Unit tests (`pnpm test`) need no services and stay fast, so they are part of `pnpm check`.
  - Integration tests (`pnpm test:integration`) run the API against a real PostgreSQL and Redis.
  - The e2e test (`pnpm test:e2e`) opens the built apps in Chromium.
- **Testcontainers for the integration tests.** Every run starts with an empty database on a free port, so
  it can't damage development data. The image versions are read from `docker-compose.yml`. The files run
  one after another, because they share that database.
- **Docker Compose for the e2e test and the migrations check,** started as the README describes. This
  tests the instructions too.
- **Every check is its own CI job.** They run in parallel, and the name of a failed one says what is
  wrong. Each job runs the same command you run locally.
- **CI fails on stale generated code.** It regenerates the API types and compares them with the committed
  ones, and compares a freshly migrated database with the Prisma schema.
- **Coverage is reported, not enforced.** There is too little code yet for a sensible threshold.
- **Actions are pinned to a commit,** because a tag can be moved to other code. The workflow can only read
  the repository. Dependabot updates the pins weekly.
- **Dependabot groups minor and patch updates into one weekly pull request.** New major versions of the
  frameworks (NestJS, Fastify, Prisma, React, Vite and TypeScript) are ignored, because they have to be
  upgraded together and on purpose. Security updates still come.
- **gitleaks scans the whole history in CI.** The Git hook runs it only where it is installed, as an early
  warning. It runs from its image, so there is no action in between that needs a token or a licence.
- **The API image is built and started in CI, but not published.** It runs as a user without privileges
  and contains only production dependencies.

## Alternatives considered

- **Service containers of GitHub Actions** instead of Testcontainers. Rejected: the tests would need
  different preparation on a developer's machine.
- **SQLite or an in-memory database.** Rejected: it behaves differently from PostgreSQL exactly where these
  tests matter.
- **Starting the development servers for the e2e test.** Rejected: the build is what users get.
- **More browsers.** Not now: the app uses nothing that depends on the browser, and each one makes CI
  slower.
- **Retrying failed e2e tests.** Rejected: it hides tests that fail at random.

## Consequences

- `pnpm check` passing doesn't mean that CI passes. The README lists the commands for the rest.
- The names of the jobs are also the required checks on GitHub, so renaming one means changing
  [the settings](../publishing.md) too.
- Dependabot can't fix a vulnerable package when the package that needs it allows no fixed version. Those
  are overridden in `pnpm-workspace.yaml`, with a comment that says when to remove each one.
- Dependabot doesn't update the version of gitleaks in `ci.yml`, because it is not an action.
- The image has no Prisma CLI, so it can't apply migrations. Deployment will have to decide how to do that.
- The image leaves out Prisma's query compilers for other databases. Changing the database means changing
  the `Dockerfile`.
