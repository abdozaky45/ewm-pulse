# packages/contracts

API types generated from the OpenAPI document that `apps/api` produces, so the web app and the API
cannot drift apart.

After changing a route or a DTO, regenerate the types and commit the result with the change:

```bash
pnpm contracts:generate
```

- `src/openapi.generated.ts` is generated. Never edit it: change the API instead.
- `src/index.ts` is what other packages import: `paths` for the routes, `Schemas` for the DTOs.

The package holds types only, so nothing from it ends up in the web app's bundle.
