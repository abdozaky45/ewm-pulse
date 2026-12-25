/** What is on the x-axis, for charts whose labels don't say it. A screen reader hears it with the chart. */
export function AxisTitle({ children }: { children: string }) {
  return (
    <p aria-hidden className="text-muted-foreground mt-1 text-center text-xs">
      {children}
    </p>
  );
}
