import { ActivityIcon } from 'lucide-react';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Link, useLocation } from 'react-router';

import { FilterBar, useFilterSearch } from '@/features/filters';

import { lazyPage } from '../router/lazy-page';
import { pages } from '../router/pages';
import { LanguageSwitch } from './language-switch';
import { MobileNav } from './mobile-nav';
import { ThemeToggle } from './theme-toggle';

/** Loaded later, like the page of the same feature. Otherwise that page would be in the first chunk, too. */
const LastSynced = lazyPage(async () => (await import('@/features/sync')).LastSynced);

export function Header() {
  const { pathname } = useLocation();
  const search = useFilterSearch();
  const hasFilters = pages.some((page) => page.path === pathname && page.hasFilters);

  return (
    // One line where there is a sidebar, which begins right below it. On a phone the filters have a line of their own.
    <header className="bg-card sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b px-4 py-2 md:h-14 md:flex-nowrap md:gap-4 md:py-0">
      <MobileNav />
      <Link
        to={{ pathname: '/', search }}
        className="focus-visible:ring-ring flex min-w-0 shrink-0 items-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-2 lg:w-56"
      >
        <ActivityIcon aria-hidden className="text-primary size-5 shrink-0" />
        <span className="truncate">ewm-pulse</span>
      </Link>
      {hasFilters && (
        <div className="order-last w-full min-w-0 md:order-none md:w-auto">
          <FilterBar />
        </div>
      )}
      <div className="ms-auto flex shrink-0 items-center gap-2">
        {/* The app works without it. */}
        <ErrorBoundary fallback={null}>
          <Suspense>
            <LastSynced search={search} />
          </Suspense>
        </ErrorBoundary>
        <LanguageSwitch />
        <ThemeToggle />
      </div>
    </header>
  );
}
