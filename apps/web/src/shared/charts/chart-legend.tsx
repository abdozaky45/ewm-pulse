import { t } from '@/shared/i18n';

import { type ChartSeries, lighter, seriesColor } from './chart-series';

interface ChartLegendProps<Row> {
  series: readonly ChartSeries<Row>[];
  /** What a lighter colour means, when there is one in the chart. */
  lighterLabel?: string | undefined;
}

/** Names the series. A single one needs no legend: the title of the card names it. */
export function ChartLegend<Row>({ series, lighterLabel }: ChartLegendProps<Row>) {
  const items = [
    ...(series.length < 2
      ? []
      : series.map((item, index) => ({
          key: item.key,
          label: item.label,
          style: { background: seriesColor(item, index) },
        }))),
    ...(lighterLabel === undefined
      ? []
      : [
          {
            key: 'lighter',
            label: lighterLabel,
            style: { background: lighter('var(--muted-foreground)') },
          },
        ]),
  ];
  if (items.length === 0) {
    return null;
  }
  return (
    <ul aria-label={t('chart.legend')} className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {items.map(({ key, label, style }) => (
        <li key={key} className="text-muted-foreground flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-xs" style={style} />
          {label}
        </li>
      ))}
    </ul>
  );
}
