---
name: dashboard-card
description: Put a number, chart or table from a KPI endpoint on a page of the dashboard - hook with filters and refresh, card with loading, empty, error and stale states, and its tests. Use whenever a card is added to or changed on a page in apps/web.
---

# Dashboard card

The example to follow is "Open tasks by age": `use-task-aging.ts`, `task-aging-card.tsx` and
`task-aging-card.test.tsx` in `src/features/warehouse-tasks/`. All paths below start at `apps/web/`.

If the number doesn't exist yet, begin with the `new-kpi` skill.

## 1. Hook

One per endpoint, in the feature's `api/`. Several cards can use it: TanStack Query sends one request.

```ts
// src/features/warehouse-tasks/api/use-task-aging.ts
export function useTaskAging({ warehouseCode }: Pick<Filters, 'warehouseCode'>) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: warehouseTasksKeys.taskAging({ warehouseCode }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/task-aging', { query: { warehouseCode }, signal }),
  });
}
```

- `LIVE_DATA` asks again every minute and when somebody comes back to the tab, never in a hidden tab. It
  also keeps the old numbers on the screen while those of another warehouse load.
- A KPI about a period takes `...toRangeQuery(range)` as well. One about "now" must not: the range would
  then change nothing except the cache key. Say "Right now" in its description.

## 2. Card

A card takes the filters as props and calls the hook itself. The page reads the filters once, with
`useFilters()`.

| To show                   | Use                                                              |
| ------------------------- | ---------------------------------------------------------------- |
| One number                | `KpiTile` from `@/shared/charts/kpi-tile`                        |
| A chart                   | One of the cards in `@/shared/charts`; see the `new-chart` skill |
| A table, or anything else | `DataCard` from `@/shared/ui/data-card`, as `CycleTimeTableCard` |

Pass the result of the hook as `query`, as it is. The card then handles loading, errors with "Try again",
"As of …", the "Stale" badge, and data that has not been synced yet. What is left for you:

- **Texts.** Every one is a key in `src/shared/i18n/messages/en/` **and** `ar/`, read with `t()` while rendering, never
  in a constant at the top of a file. Put numbers and names into gaps, `t('overview.overdue', { count })`, and don't
  join parts of a sentence: the order is another one in Arabic. ESLint rejects text without `t()`.
- **Direction.** Use `ms-*`, `pe-*`, `text-start` and `inset-e-*`, never left or right. Put a number or a code that
  stands next to other text into `<bdi>`, or Arabic mixes them up. A column of numbers takes `isNumber` on its
  `TableHead` and `TableCell`: it stays aligned at the units.
- **Empty.** Say in `emptyMessage` why there is nothing, in plain words: "No open tasks right now:
  everything is done." For a period, use `describeRange(range)`: "No task was confirmed today."
- **Description.** One sentence that says what is counted and for when. Whoever reads only this card must
  understand it.
- **Unknown values.** Don't hide them. A category such as "Unknown type" appears when it has something.
- **Numbers.** Format them with `@/shared/lib/format` only, and dates in the `timeZone` of the answer. A time must name
  its zone: `formatDateTime` does, and for a column with `formatDateTimeCell`, the title does with `withZone`.
  `null` is shown as "–", never as 0.
- **A choice inside the card**, such as hourly or daily, is kept in the address with `useSearchParam`.
  Anybody can write an address, so treat an unknown value like none.

Another feature that needs the card imports it from the `index.ts` of its feature, never the hook.

## 3. Tests

Replace the hook, not `fetch`. `describeCardStates` from `@/test/card-states` checks the states that every
card has, and `readTable` reads a chart as its table, because jsdom doesn't draw charts.

```tsx
vi.mock('../api/use-task-aging');
const answer = (query: QueryStub<TaskAging>) => {
  vi.mocked(useTaskAging).mockReturnValue(query as ReturnType<typeof useTaskAging>);
};

describeCardStates({
  title: 'Open tasks by age',
  card: <TaskAgingCard warehouseCode={undefined} />,
  answer,
  data: DATA,
  empty: { data: NO_TASKS, message: 'No open tasks right now: everything is done.' },
});

it('counts open tasks by age and type', async () => {
  answer(loaded(DATA));
  renderAt(<TaskAgingCard warehouseCode="WH01" />);

  expect(useTaskAging).toHaveBeenCalledWith({ warehouseCode: 'WH01' });
  expect(await readTable('Open tasks by age')).toEqual([/* header, then one array per row */]);
});
```

Write the texts you expect by hand. `arabic.test.tsx` opens every page in Arabic and finds a forgotten text, but not a
bad one. Then add the title of the card to `CARDS` in
`e2e/tests/dashboard.spec.ts`, which checks that it gets real data.

## Done when

- `pnpm check` passes.
- You have looked at it with `pnpm demo`: both languages, both themes, 1280 and 768 pixels wide, one warehouse and all,
  30 days, and as a table.
- No text is cut off, no note wraps in a tile, and no card is mostly empty because its neighbour is higher.
- `pnpm --filter e2e screenshots` has renewed the pictures in the README.
