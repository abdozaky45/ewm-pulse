---
name: new-query-hook
description: Call an API endpoint from the web app - generated contract types, query key factory, one TanStack Query hook per endpoint, and loading and error handling. Use for every new query or mutation in apps/web.
---

# New query hook

The example to follow is `apps/web/src/features/sync/api/`. All paths below start at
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
// src/features/sync/api/sync.keys.ts
export const syncKeys = {
  all: ['sync'] as const,
  status: () => [...syncKeys.all, 'status'] as const,
  /** For all lists of runs, whatever their filters. */
  runs: () => [...syncKeys.all, 'runs'] as const,
  runsPage: (query: SyncRunsQuery) => [...syncKeys.runs(), query] as const,
};
```

## 3. Query

One hook per endpoint, in its own file. Pass `signal` on, so an outdated request is cancelled.

```ts
// src/features/sync/api/use-sync-runs.ts, shortened
export function useSyncRuns(query: SyncRunsQuery) {
  return useQuery({
    queryKey: syncKeys.runsPage(query),
    queryFn: ({ signal }) =>
      api.get('/api/v1/sync/runs', { query: { ...query, pageSize: PAGE_SIZE }, signal }),
    // Shows the old page until the new one is there, so that the table doesn't jump.
    placeholderData: keepPreviousData,
  });
}
```

`api` is in `src/shared/api/client.ts`. It returns what is inside the envelope: the data, or
`{ items, pagination }` for a paginated route. Path parameters go in `path: { id }`.
`src/shared/ui/table.tsx` and `pager.tsx` show such a list.

For a KPI, spread `LIVE_DATA` from `src/shared/api/live-data.ts` into the options. It asks again every minute
and on focus, but not in a hidden tab. The filters in the header go into the key and, with `toRangeQuery`,
into the request; see the `dashboard-card` skill.

Retries and caching are set in `src/app/providers/query-client.ts`: network and server errors are
retried twice, a rejected request never. Override them only for a reason, and write the reason down as
`src/features/system-status/api/use-readiness.ts` does.

## 4. Mutation

```ts
// src/features/sync/api/use-trigger-sync.ts, shortened
export function useTriggerSync() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas['TriggerSyncDto']) => api.post('/api/v1/sync/trigger', { body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: syncKeys.runs() }),
  });
}
```

## 5. Errors

Every failed call is an `ApiError` (`src/shared/api/api-error.ts`) with `code`, `status`, `details` and
`requestId`.

| What failed | Who shows it                                                               | What you do                                  |
| ----------- | -------------------------------------------------------------------------- | -------------------------------------------- |
| A query     | The component, where the data would be, with `QueryError`, or its card     | Handle `error` before `data`                 |
| A mutation  | The mutation cache, as one toast                                           | Nothing. Don't show another message          |
| A form      | `Form`, at each field. What has no field on the screen goes into the toast | Return `mutateAsync(values)` from `onSubmit` |

- The mutation cache decides about the toast for forms as well: none when every detail is shown at a
  field. It matches `details[].path` to the `name` of the inputs, so a new kind of field must pass on
  the `name` it gets from react-hook-form.
- `sonner` can't be imported in a feature, and `fetch` can't be called there. ESLint checks both.
- When an error code is really an answer, turn it into data in the query function, as
  `src/features/system-status/api/use-readiness.ts` does with `NOT_READY`.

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

The cards of the dashboard are tested without their hook; see the `dashboard-card` skill. A hook that turns
its arguments into something else then needs a test of its own, as `use-throughput.test.tsx`.

## Done when

- `pnpm check` passes.
- Only `components/` and `pages/` of the same feature use the hook. Other features get a component from
  `index.ts` instead.
