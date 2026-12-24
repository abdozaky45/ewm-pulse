# 3. Web foundation

- Status: accepted
- Date: 2026-12-24

## Context

Phase 3 sets up what every page of the dashboard will build on. The choices here decide how pages get
their data, how they fail and how they look, so they should be the same everywhere from the start.

## Decision

- **Generated API types, committed.** `openapi-typescript` turns the API's OpenAPI document into
  `packages/contracts`. The file is in Git, so the web app type-checks without building the API, and a
  change to the API shows up in review.
- **Our own small API client** on top of `fetch`, typed by the generated routes. It unwraps the
  response envelope and turns every failure into one `ApiError`.
- **TanStack Query for server state, and no global client store.** The theme is the only state that
  the whole app shares, and it lives in a class on `<html>`.
- **One place per kind of error.** Queries fail inline and mutations through the mutation cache. Only
  that file and the component that renders toasts may import the toast library. When a form can show
  every problem at a field, the cache shows no toast. It hears of an error before the form does, so a
  form announces its fields when it submits.
- **React Router in declarative mode.** TanStack Query loads the data, so the router's loaders and
  actions would be a second way to do the same.
- **Error boundaries of our own,** one around each page and one at the root. They reset with "Try
  again", and the one around a page also resets on navigation.
- **Tokens as the only colours.** Tailwind's palette is removed, and ESLint rejects colour values
  outside `src/app/styles/tokens.css`. The chart colours are chosen for colour blindness and for
  contrast on the card of each theme.
- **The browser calls the API at its own origin.** `VITE_API_URL` is `/` by default: the dev server
  forwards `/api` and `/health`, and a reverse proxy can do the same in production. The API therefore
  needs no CORS.
- **The environment is checked when Vite starts,** because Vite writes the values into the bundle. A
  bad value stops both the dev server and the build.

## Alternatives considered

- **Redux.** Rejected: almost all state here comes from the server.
- **`openapi-fetch`.** It types requests in a similar way, but unwrapping the envelope and normalising
  errors would still be our code around it.
- **Generated hooks,** for example with Orval. Rejected for now: a hook is a few lines, and writing it
  leaves keys and polling visible.
- **Generating the types on install or build.** Rejected: every web build would first need the API.
- **Vite's own `.env` loading.** Turned off: the shared `.env` sets `NODE_ENV=development`, which Vite
  would also apply to production builds.
- **shadcn's sidebar component.** Rejected: it is larger than our file limit and does far more than
  five links need.

## Consequences

- After a change to a route or DTO, someone must run `pnpm contracts:generate`. Until CI checks this in
  Phase 4, forgetting it goes unnoticed.
- Setting `VITE_API_URL` to another origin needs CORS in the API first.
- Changing `VITE_API_URL` needs a new build.
- An override in `pnpm-workspace.yaml` lets `openapi-typescript` 7 run with TypeScript 6, which it does
  not declare yet.
