---
name: new-chart
description: Show data as a chart or KPI in the web app using the shared chart cards and colour tokens in apps/web/src/shared/charts, including loading, empty and error states. Use for every new chart or KPI tile, and before adding a new kind of chart.
---

# New chart

All paths below start at `apps/web/`. To see every component in every state, run `pnpm dev` and open
`/dev/charts`. The page is `src/app/showcase/charts-page.tsx`.

This skill is about the drawing. The hook, the states and the tests around it are in the `dashboard-card`
skill.

## 1. Pick the component

| The reader wants to know                      | Use              | For example                  |
| --------------------------------------------- | ---------------- | ---------------------------- |
| One number, and whether it is improving       | `KpiTile`        | `OverviewTiles`              |
| How values develop over time                  | `LineChartCard`  | `CycleTimeChartCard`         |
| How categories compare, or add up (`stacked`) | `BarChartCard`   | `ThroughputCard`             |
| How full things are, with names of any length | `RankedBarsCard` | `StorageTypeUtilizationCard` |

Never draw two scales in one chart. Use two charts.

## 2. Connect it to a query

```tsx
<BarChartCard
  title={t('aging.title')}
  description={t('aging.description')}
  emptyMessage={t('aging.empty')}
  query={useTaskAging({ warehouseCode })}
  rows={(data) => (data.total === 0 ? [] : data.groups.map(toRow))}
  xKey="age"
  xLabel={t('aging.age')}
  series={taskTypesWith((type) => (data?.byType[type] ?? 0) > 0)}
  stacked
/>
```

- `rows` makes one row per point or category. No rows mean that there is nothing to show.
- `null` leaves a gap in a line. Don't replace a missing value with 0.
- `xKey` must name a text column and the `key` of a series a number column. The compiler checks both.
- Groups always have their name below them, on two lines where one is too short. Keep it short all the same, and look at
  it on a phone, in Arabic too.
- For times, `xKey` is the moment itself, and `formatX` writes it. The function gets the time zone.
  `formatXLong` is for the tooltip and the table, which have more space. Add `hasTimeAxis`: the chart then says in
  which time zone its days or hours are.
- `measure` says how to write the values: `AMOUNT` by default, `DURATION` for milliseconds.
- "View as table" and the label for screen readers are there without your help. Both come from `rows`,
  `xLabel` and `series`.
- `unfinished` marks a bar that still grows, such as today: `{ x, label: t('throughput.todaySoFar') }`. It gets a
  lighter fill, and the label is in the legend, the tooltip and the table. Without it, today looks like a drop. The
  API says with `isFinal` whether a part of a period is over.
- `isZoomed` lets the axis of a line chart begin near the lowest value. Only for a total whose small
  changes matter, and the description must say it. A bar always begins at zero.

A `KpiTile` takes functions that find the number and what is said about it:

```tsx
<KpiTile
  label={t('overview.confirmedIn24Hours')}
  query={useOverview(filters)}
  value={({ throughput }) => throughput.last24Hours}
  trend={({ throughput }) => ({
    change: throughput.changePercent,
    period: t('overview.vsDayBefore'),
    goodWhen: 'up',
  })}
  to={{ pathname: '/warehouse-tasks', search: useFilterSearch() }}
/>
```

`goodWhen` decides the colour. Percentages are in percent, as the API sends them: `3.8` is "+3.8%".

## 3. Colours

- Series take `--chart-1` to `--chart-8` by their position. Don't pass a colour value: ESLint rejects
  it, and it would not follow the theme.
- When series come and go, for example with a filter, give each a fixed `color: 1` to `8`. Otherwise
  the ones that remain change colour. Keep them in one list per subject, as `lib/task-types.ts` does, so
  that a type has the same colour on every page. `none` is grey, for what has no name.
- Use at most eight series, and preferably four. Combine the rest into "Other".
- `good`, `warning` and `critical` are for states, never for a series.
- The values are in `src/app/styles/tokens.css`. When you change one, check colour blindness and
  contrast against `--card` in both themes.

## 4. A new kind of chart

Only when none of the cards fits. Only `src/shared/charts` may import Recharts.

1. Copy `bar-chart-card.tsx`. Keep `ChartCard` around it, and use what is in `chart-frame.ts`,
   `ChartLegend` and `ChartTooltip`, so it looks like the others. Give the drawing an `aria-label` with
   `describeChart`.
2. Take colours from `seriesColor()`. Turn animation off, because it replays with every refresh.
3. Put the drawing into `Plot`. It keeps the axes from left to right in Arabic, while title, legend and tooltip follow
   the page. Wrap Arabic text on an axis in `isolate()`, or a number in it ends up on the wrong side.
4. Add it to the showcase, with sample data from `src/app/showcase/sample-data.ts`.

Numbers and dates that more than one chart needs are formatted in `src/shared/lib/format.ts`.

## 5. Tests

`chart-card.test.tsx`, `chart-frame.test.ts` and `kpi-tile.test.tsx` cover the shared parts. Test each
card of a page as the `dashboard-card` skill says. jsdom does no layout, so look at the drawing in the
browser.

## Done when

- `pnpm check` passes.
- You have looked at the chart in both themes and both languages with `pnpm demo`, tried its tooltip, and read it as a
  table.
