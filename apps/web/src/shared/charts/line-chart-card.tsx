import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';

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

/** Values over time. A `null` value leaves a gap in its line. */
export function LineChartCard<Row extends object>({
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
          <LineChart responsive style={CHART_SIZE} margin={CHART_MARGIN} data={rows}>
            <CartesianGrid {...gridProps} />
            <XAxis {...xAxisProps} dataKey={xKey} tickFormatter={formatX} />
            <YAxis {...yAxisProps} tickFormatter={formatTick} />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: 'var(--chart-axis)' }}
              content={({ active, payload, label }) => (
                <ChartTooltip {...{ active, payload, label, formatValue }} formatLabel={formatX} />
              )}
            />
            {series.map((item, index) => (
              <Line
                key={item.key}
                dataKey={item.key}
                name={item.label}
                stroke={seriesColor(item, index)}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </>
      )}
    </ChartCard>
  );
}
