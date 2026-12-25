# @ewm-pulse/e2e

Playwright tests of the whole application in Chromium: the built API and web app, with a real PostgreSQL
and Redis, and the SAP mock.

```sh
pnpm --filter e2e browser     # once, to download Chromium
docker compose up -d --wait
pnpm test:e2e                 # from the root of the repository; builds both apps first
```

The tests start the SAP mock on port 3191, the API on port 3190 and the web app on port 4190, so `pnpm dev`
can keep running. `pnpm demo` can't: the tests build the web app again, which the demo is serving.

They find PostgreSQL and Redis through `.env`, but use the database `ewm_pulse_e2e` and the Redis database 1,
so they never change the data of `pnpm dev`. They never call SAP either, whatever `.env` says.

After a failure, `pnpm --filter e2e exec playwright show-report` opens the report with a trace of every
step.

## Screenshots

The pictures in the README come from a script, so that they can be taken again after a change:

```sh
pnpm demo                       # in another terminal; wait until it says that the warehouses have caught up
pnpm --filter e2e screenshots   # writes docs/screenshots/
```

They show every page in English, and the overview in Arabic as well, each in both themes.

Shortly after midnight, a day has not much to show. Then start the demo in another time zone, such as
`TIME_ZONE=America/New_York`. Look at every picture before you commit it.

## What belongs here

Keep this suite small. It checks that the parts work together; details belong in the tests of `apps/api`
and `apps/web`, which are faster and say more precisely what broke.
