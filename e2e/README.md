# @ewm-pulse/e2e

Playwright tests of the whole application in Chromium: the built API and web app, with a real PostgreSQL
and Redis, and the SAP mock.

```sh
pnpm --filter e2e browser     # once, to download Chromium
docker compose up -d --wait
pnpm test:e2e                 # from the root of the repository; builds both apps first
```

The tests start the SAP mock on port 3191, the API on port 3190 and the web app on port 4190, so `pnpm dev`
can keep running. They find PostgreSQL and Redis through `.env`, but use the database `ewm_pulse_e2e` and
the Redis database 1, so they never change the data of `pnpm dev`. They never call SAP either, whatever
`.env` says.

After a failure, `pnpm --filter e2e exec playwright show-report` opens the report with a trace of every
step.

Keep this suite small. It checks that the parts work together; details belong in the tests of `apps/api`
and `apps/web`, which are faster and say more precisely what broke.
