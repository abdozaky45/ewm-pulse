import { Text, usePlotArea, type XAxisTickContentProps } from 'recharts';

const FONT_SIZE = 12;
const GAP = 6;

/** The name of a group under its bars, on a second line where one is too short, such as on a phone. */
export function GroupLabel({
  x,
  y,
  index,
  payload,
  tickFormatter,
  visibleTicksCount,
}: XAxisTickContentProps) {
  const plot = usePlotArea();
  return (
    <Text
      {...{ x, y }}
      {...(plot && { width: plot.width / visibleTicksCount - GAP })}
      maxLines={2}
      // Arabic letters reach further up and down than Latin ones.
      lineHeight="1.35em"
      textAnchor="middle"
      verticalAnchor="start"
      fill="var(--muted-foreground)"
      // Recharts measures a word with the style, and would overlook an attribute.
      style={{ fontSize: FONT_SIZE }}
    >
      {tickFormatter ? tickFormatter(payload.value, index) : String(payload.value)}
    </Text>
  );
}
