import { Fragment } from 'react';
import { Outlet } from 'react-router';

import { useLanguage } from '@/shared/hooks/use-language';
import { useScrollToTop } from '@/shared/hooks/use-scroll-to-top';
import { t } from '@/shared/i18n';

import { Header } from './header';
import { SidebarNav } from './sidebar-nav';

const CONTENT_ID = 'content';

/** The frame around every page. */
export function AppShell() {
  // The header, the sidebar and everything in them render again in the new language.
  const { language } = useLanguage();
  useScrollToTop();

  return (
    <>
      <a
        href={`#${CONTENT_ID}`}
        className="bg-primary text-primary-foreground sr-only z-20 rounded-md px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:inset-s-2"
      >
        {t('app.skipToContent')}
      </a>
      <Header />
      <div className="flex">
        <aside className="bg-card sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 overflow-y-auto border-e p-3 md:block">
          <SidebarNav />
        </aside>
        <main id={CONTENT_ID} tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none md:p-8">
          {/* The router keeps the page as it was, so that a page needs a new start for new texts. */}
          <Fragment key={language}>
            <Outlet />
          </Fragment>
        </main>
      </div>
    </>
  );
}
