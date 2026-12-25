import type { ReactNode } from 'react';

/**
 * Around what Recharts draws. Time runs from left to right in every language, like in the charts that people know from
 * elsewhere, and Recharts places its texts as if nothing else existed. Legend, title and tooltip follow the page.
 */
export function Plot({ children }: { children: ReactNode }) {
  return <div dir="ltr">{children}</div>;
}
