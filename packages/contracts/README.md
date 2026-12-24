# packages/contracts

API types generated from the OpenAPI document that `apps/api` produces, so the web app and the API
cannot drift apart.

This is a placeholder until the web app needs the types. The API already writes its document with
`pnpm --filter api openapi`. Files here will be generated from it: change the API and regenerate them
instead of editing them by hand.
