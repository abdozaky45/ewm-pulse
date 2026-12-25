import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';

/** Begins every page at its top, also after "back". Another filter is not another page, so it moves nothing. */
export function useScrollToTop(): void {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    // Or the browser would go back to the old position, after the page has already been shown.
    window.history.scrollRestoration = 'manual';
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
}
