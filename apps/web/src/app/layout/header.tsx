import { ActivityIcon } from 'lucide-react';
import { Link } from 'react-router';

import { MobileNav } from './mobile-nav';
import { ThemeToggle } from './theme-toggle';

export function Header() {
  return (
    <header className="bg-card sticky top-0 z-10 flex h-14 items-center gap-2 border-b px-4">
      <MobileNav />
      <Link to="/" className="flex items-center gap-2 font-semibold">
        <ActivityIcon aria-hidden className="text-primary size-5" />
        ewm-pulse
      </Link>
      <div className="ml-auto flex items-center gap-2">
        {/* A placeholder: the sync feature will supply the time. */}
        <p className="text-muted-foreground text-sm">Not synced yet</p>
        <ThemeToggle />
      </div>
    </header>
  );
}
