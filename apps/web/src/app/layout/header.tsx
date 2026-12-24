import { ActivityIcon } from 'lucide-react';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Link } from 'react-router';

import { lazyPage } from '../router/lazy-page';
import { MobileNav } from './mobile-nav';
import { ThemeToggle } from './theme-toggle';

/** Loaded later, like the page of the same feature. Otherwise that page would be in the first chunk, too. */
const LastSynced = lazyPage(async () => (await import('@/features/sync')).LastSynced);

export function Header() {
  return (
    <header className="bg-card sticky top-0 z-10 flex h-14 items-center gap-2 border-b px-4">
      <MobileNav />
      <Link to="/" className="flex min-w-0 items-center gap-2 font-semibold">
        <ActivityIcon aria-hidden className="text-primary size-5 shrink-0" />
        <span className="truncate">ewm-pulse</span>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        {/* The app works without it. */}
        <ErrorBoundary fallback={null}>
          <Suspense>
            <LastSynced />
          </Suspense>
        </ErrorBoundary>
        <ThemeToggle />
      </div>
    </header>
  );
}
