import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';

import { formatNumber, formatTick } from '../lib/format';
import { ChartCard } from './chart-card';
import {
  type CartesianChartProps,
  CHART_MARGIN,
  CHART_SIZE,
  gridProps,
  xAxisProps,
  yAxisProps,
} from './chart-frame';
import { ChartLegend } from './chart-legend';
import { seriesColor } from './chart-series';
import { ChartTooltip } from './chart-tooltip';

const MAX_BAR_WIDTH = 24;
/** Rounded where the value ends, square where the bar starts. */
const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];

/** Values per category. Several series stand next to each other. */
export function BarChartCard<Row extends object>({
  xKey,
  series,
  formatX = String,
  formatValue = formatNumber,
  ...card
}: CartesianChartProps<Row>) {
  return (
    <ChartCard {...card}>
      {(rows) => (
        <>
          <ChartLegend series={series} />
          <BarChart responsive style={CHART_SIZE} margin={CHART_MARGIN} data={rows} barGap={2}>
            <CartesianGrid {...gridProps} />
            <XAxis {...xAxisProps} dataKey={xKey} tickFormatter={formatX} />
            <YAxis {...yAxisProps} tickFormatter={formatTick} />
            <Tooltip
              isAnimationActive={false}
              cursor={{ fill: 'var(--muted)' }}
              content={({ active, payload, label }) => (
                <ChartTooltip {...{ active, payload, label, formatValue }} formatLabel={formatX} />
              )}
            />
            {series.map((item, index) => (
              <Bar
                key={item.key}
                dataKey={item.key}
                name={item.label}
                fill={seriesColor(item, index)}
                maxBarSize={MAX_BAR_WIDTH}
                radius={BAR_RADIUS}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </>
      )}
    </ChartCard>
  );
}
