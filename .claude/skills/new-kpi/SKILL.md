---
name: new-kpi
description: Add or change a KPI in apps/api/src/kpis end to end - its definition in docs/kpis.md, the SQL, the endpoint under /api/v1/kpis, how fresh it is, the cache and a golden test with exact numbers. Use for every new number that is calculated from the synced data, and for every change to what an existing one counts.
---

# New KPI

The example to follow is task aging: `application/get-task-aging.use-case.ts` and what it uses. Paths start at
`apps/api/src/kpis/`, unless they start with `apps/`, `docs/` or `packages/`.

A KPI reads only our PostgreSQL, never SAP and never through `SapEwmPort`.

## 1. Definition

Write it in `docs/kpis.md` before any code: the question in plain English, the formula, the source, the caveats, and
what the sandbox shows. Answer these first:

| Question                              | Where to look                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| Do we have the data?                  | `apps/api/prisma/schema/`. If not, the `sync-entity` skill comes first, or there is no KPI |
| Is the field what its name says?      | `docs/sap/ewm-primer.md`: some are not verified, and some mean something else in SAP       |
| Is it about now, or about a time?     | See below. It decides which records count                                                  |
| Can the numbers be added up?          | Quantities only per unit. Medians never                                                    |
| Does it belong to a KPI that we have? | Then add a field there. A page should not need two requests for one card                   |

The rules in "Which records count" of `docs/kpis.md` hold for every KPI:

- **Now:** `deleted_at IS NULL`. It ignores the range.
- **The past:** also deleted records, because SAP archives finished work.
- **Canceled tasks** are never done, and never open.

## 2. Domain

Rules that need no database go into `domain/`, as plain functions with a unit test in `__tests__/`: limits of groups,
percentages, what to fill in for an empty day. Use what is there:

| Need                                   | Use                                                                           |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| Hours or days, also when clocks change | `bucketsOf` in `domain/buckets.ts`                                            |
| Groups by age                          | `domain/age-groups.ts`                                                        |
| A share or a change                    | `percentOf`, `changePercent` in `domain/percentages.ts`; both can be `null`   |
| Counts by task type                    | `totalsOf` in `domain/tasks-by-type.ts`                                       |
| When a day begins                      | `apps/api/src/shared/time/local-time.ts`, never `setHours` or 24 × 60 minutes |

## 3. Query

Add a method to the port of its data, `ports/task-figures.port.ts`, `storage-figures.port.ts` or
`delivery-figures.port.ts`, and its SQL to the class in `persistence/`.

- **PostgreSQL adds up.** Never load records to count them in Node.
- Use Prisma's `groupBy` when it is enough, and otherwise `$queryRaw` with a `Row` interface that says what comes
  back. Pass values as `${…}`, never with `$queryRawUnsafe`.
- `count(*)` and `sum` arrive as `bigint` or `Decimal`. Cast in SQL: `count(*)::int`.
- Enum labels are in snake_case in PostgreSQL. `persistence/enum-labels.ts` translates both ways.
- Assign times to buckets with `width_bucket` and the boundaries from `bucketsOf`. Don't use `date_trunc`: the time
  zone rules then exist twice.
- Filter by `warehouse_code = ANY(${warehouseCodes})`. The list has only warehouses that SAP still has.
- Include the first moment of a range, and exclude the last: `>= from AND < to`.

## 4. Use case

One file in `application/`. `KpiAnswers.answer` does what all KPIs have in common, so call it and nothing else:

```ts
execute(query: KpiQuery): Promise<KpiAnswer<TaskAging>> {
  return this.answers.answer(
    { name: 'task-aging', entities: ['warehouseTasks'] },
    query,
    async ({ warehouseCodes, now, range }) => { … },
  );
}
```

- **`entities`** are all kinds of data that the KPI reads. `asOf`, `stale` and the end of the cache depend on
  them. One that is missing makes the KPI show old numbers without saying so.
- **`options`** are all parameters besides those in `KpiQuery`. They are part of the cache key: with one missing,
  two different questions get the same answer.
- **`checkRange`** throws `invalid(…)` from `domain/time-range.ts` when the KPI can't be calculated for the range, as
  `application/get-throughput.use-case.ts` does for too many hours.
- Take the time from `now`, never from `new Date()`.
- What `calculate` returns is kept as JSON. The cache turns times back into `Date`. Don't return a `Map`, a
  `bigint` or `undefined`.

There is nothing to do to invalidate the cache. Every sync run gives its entity a new version, and the versions
are part of the key.

## 5. Endpoint

1. Write the response in `dto/<name>.dto.ts`, on top of `KpiAnswerDto`, which has `asOf` and `stale`.
2. For options of its own, extend `KpiQueryDto`, as `StockQueryDto` does.
3. Add the route to `controller/kpis.controller.ts`, with the question as its summary and `@ApiErrors(400, 404)`.
   Add the use case to `kpis.module.ts`.
4. Run `pnpm contracts:generate`.

The `new-endpoint` skill explains the decorators.

## 6. Tests

1. **Golden test,** in `apps/api/test/integration/kpis.spec.ts`. `support/kpi-dataset.ts` has a small warehouse
   where it is Monday, 30 March 2026, 12:30 in Berlin.
   - Calculate the numbers by hand from the dataset, then write the test. Never copy them from the output.
   - Compare the whole answer with `toEqual`.
   - The dataset needs records that must **not** count: deleted, canceled, of a warehouse that is gone, and exactly
     on a limit. When you add records, the numbers of other KPIs change. Check each of them by hand, too.
2. **Bad parameters:** add the path to `KPIS` in `apps/api/test/kpis.spec.ts`.
3. **Speed:** add the path to `apps/api/test/performance/kpis.performance.ts`, and run `pnpm test:performance` with
   nothing else running. The limit is 200 ms.
4. A query that reads two large tables, or a long time, can be fast in this test and slow elsewhere. Look at its plan
   with `EXPLAIN` in both extremes. If an index is missing, add it with the `prisma-model` skill.
   - **Without statistics,** as in the first minute after the first sync: in a copy of the database, after
     `DELETE FROM pg_statistic`.
   - **With a year of a large warehouse:** a million tasks, or 200,000 stock records, after `ANALYZE`.

   Look out for a nested loop, or a `SubPlan` without `hashed`, over a whole table. `countBins` in
   `persistence/prisma-storage.figures.ts` had both once, and its comment says why.

The test of the cache, `apps/api/test/integration/kpi-cache.spec.ts`, covers every KPI that uses `KpiAnswers`.

## Changing what a KPI counts

Change the definition first, then the expected numbers of the golden test, then the code. Answers in the cache still
have the old numbers until the next sync, or for `KPI_CACHE_SECONDS`. If the shape of the answer changes,
give the KPI another `name`, so that nobody gets an old one.

## Done when

- `pnpm check` and `pnpm test:integration` pass, and `pnpm contracts:generate` changes nothing.
- `docs/kpis.md` has the definition, its row in the first table, and what the sandbox shows.
- With `pnpm dev`, the endpoint answers with numbers that fit the Sync page.
