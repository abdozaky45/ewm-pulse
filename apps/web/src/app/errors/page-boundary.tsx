import type { ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { useLocation } from 'react-router';

import { ErrorFallback } from './error-fallback';

/** Keeps a crash inside the page: the shell still works, and going to another page recovers. */
export function PageBoundary({ children }: { children: ReactNode }) {
  const { key } = useLocation();

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback} resetKeys={[key]}>
      {children}
    </ErrorBoundary>
  );
}
