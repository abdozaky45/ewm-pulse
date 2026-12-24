import { type ComponentType, Suspense } from 'react';
import { Route, Routes } from 'react-router';

import { PageBoundary } from '../errors/page-boundary';
import { AppShell } from '../layout/app-shell';
import { NotFoundPage } from './not-found-page';
import { PageSkeleton } from './page-skeleton';
import { pages } from './pages';

function page(Component: ComponentType) {
  return (
    <PageBoundary>
      <Suspense fallback={<PageSkeleton />}>
        <Component />
      </Suspense>
    </PageBoundary>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        {pages.map(({ path, Component }) => (
          <Route key={path} path={path} element={page(Component)} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
