import { t } from '@/shared/i18n';

import { type ChartSeries, seriesColor } from './chart-series';

/** Names the series. A single one needs no legend: the title of the card names it. */
export function ChartLegend<Row>({ series }: { series: readonly ChartSeries<Row>[] }) {
  if (series.length < 2) {
    return null;
  }
  return (
    <ul aria-label={t('chart.legend')} className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {series.map((item, index) => (
        <li key={item.key} className="text-muted-foreground flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2.5 rounded-xs"
            style={{ background: seriesColor(item, index) }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
