import { t } from '@/shared/i18n';

import { formatPercent } from '../lib/format';
import type { FreshData } from '../ui/freshness';
import { ChartCard, type ChartCardProps } from './chart-card';
import type { ChartColumn } from './chart-table';

export interface RankedBar {
  readonly key: string;
  readonly label: string;
  /** How much of the whole length. `null` when there is no whole. */
  readonly percent: number | null;
  /** What the percentage is made of, such as "120 of 400 bins". */
  readonly detail: string;
}

interface RankedBarsCardProps<T extends FreshData, Row extends RankedBar> extends ChartCardProps<
  T,
  Row
> {
  columns: readonly ChartColumn<Row>[];
}

/**
 * How full things are, one line each, in the order of the rows. For names that need space and for any number of rows,
 * which a chart with an x-axis has no room for. Each value stands next to its bar, so there is no tooltip.
 */
export function RankedBarsCard<T extends FreshData, Row extends RankedBar>({
  columns,
  ...card
}: RankedBarsCardProps<T, Row>) {
  return (
    <ChartCard {...card} columns={() => columns}>
      {(rows) => (
        <div
          // Somebody without a mouse needs the focus on it to scroll.
          tabIndex={0}
          role="region"
          aria-label={t('card.scrollable', { title: card.title })}
          className="focus-visible:ring-ring max-h-96 overflow-y-auto rounded-md outline-none focus-visible:ring-2"
        >
          <ul className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-3 pe-3 text-sm">
            {rows.map(({ key, label, percent, detail }) => (
              <li key={key} className="col-span-3 grid grid-cols-subgrid items-center">
                <span className="whitespace-nowrap">{label}</span>
                <span aria-hidden className="bg-muted h-3 rounded-xs">
                  <span
                    className="block h-full rounded-e-xs"
                    style={{ width: `${String(percent ?? 0)}%`, background: 'var(--chart-1)' }}
                  />
                </span>
                <span className="text-end whitespace-nowrap tabular-nums rtl:text-start">
                  {/* Each on its own. Otherwise the numbers of both would be mixed up from right to left. */}
                  <bdi className="font-medium">
                    {percent === null ? '–' : formatPercent(percent)}
                  </bdi>
                  <bdi className="text-muted-foreground ms-2 hidden text-xs sm:inline">
                    {detail}
                  </bdi>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
