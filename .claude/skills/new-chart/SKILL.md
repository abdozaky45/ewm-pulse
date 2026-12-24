---
name: new-chart
description: Show data as a chart or KPI in the web app using the shared chart cards and colour tokens in apps/web/src/shared/charts, including loading, empty and error states. Use for every new chart or KPI tile, and before adding a new kind of chart.
---

# New chart

All paths below start at `apps/web/`. To see every component in every state, run `pnpm dev` and open
`/dev/charts`. The page is `src/app/showcase/charts-page.tsx`.

## 1. Pick the component

| The reader wants to know                | Use             |
| --------------------------------------- | --------------- |
| One number, and whether it is improving | `KpiTile`       |
| How values develop over time            | `LineChartCard` |
| How categories compare                  | `BarChartCard`  |

Never draw two scales in one chart. Use two charts.

## 2. Connect it to a query

The cards handle loading, empty and error themselves. Pass the result of the query as it is.

```tsx
const { data, error, refetch } = useTasksPerDay();

<LineChartCard
  title="Warehouse tasks per day"
  data={data}
  error={error}
  onRetry={() => void refetch()}
  xKey="day"
  formatX={formatDay}
  series={[
    { key: 'created', label: 'Created' },
    { key: 'confirmed', label: 'Confirmed' },
  ]}
/>;
```

- `data` is one row per point or category. `undefined` means loading, `[]` means empty.
- `null` leaves a gap in a line. Don't replace a missing value with 0.
- `xKey` must name a text column and `key` a number column. The compiler checks both.
- Say in `emptyMessage` why there may be nothing, when "No data for this period." is not enough.

For a number:

```tsx
<KpiTile
  label="Open tasks"
  value={data?.openTasks}
  error={error}
  onRetry={() => void refetch()}
  trend={{ change: 0.042, period: 'vs yesterday', goodWhen: 'down' }}
/>
```

`goodWhen` decides the colour. Fewer open tasks is good news, so there it is `down`.

## 3. Colours

- Series take `--chart-1` to `--chart-8` by their position. Don't pass a colour value: ESLint rejects
  it, and it would not follow the theme.
- When series come and go, for example with a filter, give each a fixed `color: 1` to `8`. Otherwise
  the ones that remain change colour.
- Use at most eight series, and preferably four. Combine the rest into "Other".
- `good`, `warning` and `critical` are for states, never for a series.
- The values are in `src/app/styles/tokens.css`. When you change one, check colour blindness and
  contrast against `--card` in both themes.

## 4. A new kind of chart

Only when none of the cards fits. Only `src/shared/charts` may import Recharts.

1. Copy `bar-chart-card.tsx`. Keep `ChartCard` around it, and use `gridProps`, `xAxisProps`,
   `yAxisProps`, `ChartLegend` and `ChartTooltip`, so it looks like the others.
2. Take colours from `seriesColor()`. Turn animation off, because it replays with every refresh.
3. Add it to the showcase, with sample data from `src/app/showcase/sample-data.ts`.

Numbers and dates that more than one chart needs are formatted in `src/shared/lib/format.ts`.

## 5. Tests

`chart-card.test.tsx` and `kpi-tile.test.tsx` cover the states. Test what you add: how the data is
prepared for the chart. jsdom does no layout, so look at the drawing in the browser.

## Done when

- `pnpm check` passes.
- You have looked at the chart in both themes, with real-looking amounts of data, and tried its tooltip.
