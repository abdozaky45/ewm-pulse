# @ewm-pulse/e2e

Playwright tests of the whole application in Chromium: the built API and web app, with a real PostgreSQL
and Redis, and the SAP mock.

```sh
pnpm --filter e2e browser     # once, to download Chromium
docker compose up -d --wait
pnpm test:e2e                 # from the root of the repository; builds both apps first
```

The tests start the SAP mock on port 3191, the API on port 3190 and the web app on port 4190, so `pnpm dev`
can keep running. They read `.env` like the apps do, but never call SAP, whatever it says.

After a failure, `pnpm --filter e2e exec playwright show-report` opens the report with a trace of every
step.

Keep this suite small. It checks that the parts work together; details belong in the tests of `apps/api`
and `apps/web`, which are faster and say more precisely what broke.
