import type { TooltipContentProps } from 'recharts';

type Props = Pick<TooltipContentProps, 'active' | 'payload' | 'label'> & {
  formatLabel: (label: string) => string;
  formatValue: (value: number) => string;
};

export function ChartTooltip({ active, payload, label, formatLabel, formatValue }: Props) {
  if (!active || payload.length === 0) {
    return null;
  }
  return (
    <div className="bg-card text-card-foreground rounded-md border px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground mb-1">{formatLabel(String(label))}</p>
      <ul className="space-y-1">
        {payload.map(({ dataKey, name, value, color }) => (
          <li key={String(dataKey)} className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: color }} />
            <span className="font-semibold tabular-nums">
              {typeof value === 'number' ? formatValue(value) : '–'}
            </span>
            <span className="text-muted-foreground">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
