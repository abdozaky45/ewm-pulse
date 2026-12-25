import { Outlet } from 'react-router';

import { t } from '@/shared/i18n';

import { Header } from './header';
import { SidebarNav } from './sidebar-nav';

const CONTENT_ID = 'content';

/** The frame around every page. */
export function AppShell() {
  return (
    <>
      <a
        href={`#${CONTENT_ID}`}
        className="bg-primary text-primary-foreground sr-only z-20 rounded-md px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('app.skipToContent')}
      </a>
      <Header />
      <div className="flex">
        <aside className="bg-card sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r p-3 md:block">
          <SidebarNav />
        </aside>
        <main id={CONTENT_ID} tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none md:p-8">
          <Outlet />
        </main>
      </div>
    </>
  );
}
