import type { TooltipContentProps } from 'recharts';

import { currentLanguage, directionOf, t } from '@/shared/i18n';

type Props = Pick<TooltipContentProps, 'active' | 'payload' | 'label'> & {
  formatLabel: (label: string) => string;
  formatValue: (value: number) => string;
  /** Adds the sum of all series, for bars that are stacked. */
  hasTotal?: boolean;
};

export function ChartTooltip({
  active,
  payload,
  label,
  formatLabel,
  formatValue,
  hasTotal = false,
}: Props) {
  if (!active || payload.length === 0) {
    return null;
  }
  const total = payload.reduce(
    (sum, { value }) => sum + (typeof value === 'number' ? value : 0),
    0,
  );

  return (
    <div
      dir={directionOf(currentLanguage())}
      className="bg-card text-card-foreground rounded-md border px-3 py-2 text-xs shadow-md"
    >
      <p className="text-muted-foreground mb-1">{formatLabel(String(label))}</p>
      <ul className="space-y-1">
        {payload.map(({ dataKey, name, value, color, fill }) => (
          <li key={String(dataKey)} className="flex items-center gap-2">
            <span
              aria-hidden
              className="h-0.5 w-3 rounded-full"
              style={{ background: color ?? fill }}
            />
            <span className="font-semibold tabular-nums">
              {typeof value === 'number' ? formatValue(value) : '–'}
            </span>
            <span className="text-muted-foreground">{name}</span>
          </li>
        ))}
        {hasTotal && payload.length > 1 && (
          <li className="flex items-center gap-2 border-t pt-1">
            <span aria-hidden className="w-3" />
            <span className="font-semibold tabular-nums">{formatValue(total)}</span>
            <span className="text-muted-foreground">{t('chart.total')}</span>
          </li>
        )}
      </ul>
    </div>
  );
}
