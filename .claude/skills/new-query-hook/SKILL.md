---
name: new-query-hook
description: Call an API endpoint from the web app - generated contract types, query key factory, one TanStack Query hook per endpoint, and loading and error handling. Use for every new query or mutation in apps/web.
---

# New query hook

The example to follow is `apps/web/src/features/system-status/api/`. All paths below start at
`apps/web/`, unless they start with `apps/api` or `packages`.

## 1. Types

If the endpoint is new or has changed, regenerate the types and commit them with your change:

```bash
pnpm contracts:generate
```

Never write a request or response type by hand. `api` infers both from the route. Where you need a name
for one, take it from the contracts package:

```ts
import type { Schemas } from '@ewm-pulse/contracts';

export type SyncRun = Schemas['SyncRunDto'];
```

If a route is missing there, its controller lacks `@ApiEnvelope`; see the `new-endpoint` skill.

## 2. Query keys

One factory per feature. Everything the request depends on is in the key.

```ts
// src/features/sync-runs/api/sync-runs.keys.ts
export const syncRunKeys = {
  all: ['sync-runs'] as const,
  list: (page: number) => [...syncRunKeys.all, 'list', page] as const,
  detail: (id: string) => [...syncRunKeys.all, 'detail', id] as const,
};
```

## 3. Query

One hook per endpoint, in its own file. Pass `signal` on, so an outdated request is cancelled.

```ts
// src/features/sync-runs/api/use-sync-runs.ts
export function useSyncRuns(page: number) {
  return useQuery({
    queryKey: syncRunKeys.list(page),
    queryFn: ({ signal }) => api.get('/api/v1/sync-runs', { query: { page }, signal }),
  });
}
```

`api` is in `src/shared/api/client.ts`. It returns what is inside the envelope: the data, or
`{ items, pagination }` for a paginated route. Path parameters go in `path: { id }`.

Retries and caching are set in `src/app/providers/query-client.ts`: network and server errors are
retried twice, a rejected request never. Override them only for a reason, and write the reason down as
`use-readiness.ts` does.

## 4. Mutation

```ts
// src/features/sync-runs/api/use-start-sync-run.ts
export function useStartSyncRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: StartSyncRun) => api.post('/api/v1/sync-runs', { body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: syncRunKeys.all }),
  });
}
```

## 5. Errors

Every failed call is an `ApiError` (`src/shared/api/api-error.ts`) with `code`, `status`, `details` and
`requestId`.

| What failed | Who shows it                                                               | What you do                                  |
| ----------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| A query     | The component, where the data would be, with `QueryError` or a chart card  | Handle `error` before `data`                 |
| A mutation  | The mutation cache, as one toast                                           | Nothing. Don't show another message          |
| A form      | `Form`, at each field. What has no field on the screen goes into the toast | Return `mutateAsync(values)` from `onSubmit` |

- The mutation cache decides about the toast for forms as well: none when every detail is shown at a
  field. It matches `details[].path` to the `name` of the inputs, so a new kind of field must pass on
  the `name` it gets from react-hook-form.
- `sonner` can't be imported in a feature, and `fetch` can't be called there. ESLint checks both.
- When an error code is really an answer, turn it into data in the query function, as
  `use-readiness.ts` does with `NOT_READY`.

```tsx
if (error) {
  return (
    <QueryError title="Could not load the sync runs" error={error} onRetry={() => void refetch()} />
  );
}
if (!data) {
  return <Skeleton className="h-64" />;
}
```

## 6. Tests

Render the component with `renderWithQuery` and answer `fetch` with the helpers in
`src/test/api-responses.ts`. Cover loading, the data and the error, as
`src/features/system-status/components/system-status-panel.test.tsx` does.

## Done when

- `pnpm check` passes.
- Only `components/` and `pages/` of the same feature use the hook. Other features get a component from
  `index.ts` instead.
