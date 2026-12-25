---
name: new-page
description: Add a page to the web app in apps/web - feature folder, page component, lazy route, sidebar entry and error boundary. Use for every new screen or address in the dashboard.
---

# New page

The example to follow is `apps/web/src/features/warehouse-tasks/pages/warehouse-tasks-page.tsx`. All paths
below start at `apps/web/`.

## 1. Page component

A page belongs to a feature, a folder in `src/features/` named after its subject in kebab-case. Create
the folders you have a file for: `api/`, `components/`, `pages/`, `types/`.

```tsx
// src/features/resources/pages/resources-page.tsx
import { useFilters } from '@/features/filters';
import { t } from '@/shared/i18n';
import { PageHeader } from '@/shared/ui/page-header';

import { ActiveResourcesCard } from '../components/active-resources-card';
import { ResourcesByTypeCard } from '../components/resources-by-type-card';

export function ResourcesPage() {
  const { warehouseCode, range } = useFilters();

  return (
    <>
      <PageHeader title={t('page.resources')} description={t('resources.description')} />
      <div className="grid gap-6 xl:grid-cols-2">
        <ActiveResourcesCard warehouseCode={warehouseCode} />
        <ResourcesByTypeCard warehouseCode={warehouseCode} range={range} />
      </div>
    </>
  );
}
```

- `PageHeader` renders the only `<h1>` and sets the title of the browser tab.
- A page only reads the filters and arranges components. Requests and logic go in the feature's `api/` and
  `components/`. Every card on it follows the `dashboard-card` skill.
- One column on a tablet, two from `xl` on. Put cards of about the same height next to each other, because
  the lower one is stretched.

- Add every text to `src/shared/i18n/messages/en/` **and** `messages/ar/`, in the file of its subject: `page.…` in
  `app.ts`, and the others in one per feature. The compiler reports a key that one of them lacks. Arabic is clear,
  professional Modern Standard Arabic. Look at the existing texts and use the same terms.

## 2. Public index

```ts
// src/features/resources/index.ts
export { ResourcesPage } from './pages/resources-page';
```

Everything outside the feature imports from this file. ESLint rejects anything deeper, and it rejects a
feature that imports from `src/app`.

## 3. Route and sidebar entry

Both come from one entry in the `pages` list in `src/app/router/pages.ts`. Its position is the position
in the sidebar.

```ts
{
  path: '/resources',
  title: 'page.resources',
  icon: ForkliftIcon, // from lucide-react
  // Only for filters in the header that change nothing here. The text says why, as a tooltip.
  unusedFilters: { range: 'unusedFilter.onlyNow' },
  Component: lazyPage(async () => (await import('@/features/resources')).ResourcesPage),
},
```

- Links to the page keep the filters. In a component, add them with `useFilterSearch()`.
- Keep the `import()` inside `lazyPage`, so the page gets its own chunk. A static import of the same
  feature anywhere in `src/app` would undo that.
- Use the same `page.…` text in `PageHeader`: `app-routes.test.tsx` opens every page in the list and looks
  for a heading with that text.

**A page without a sidebar entry**, such as a detail page: export
`const ResourcePage = lazyPage(…)` from `pages.ts`, and add a route above the `*` route in
`src/app/router/app-routes.tsx`:

```tsx
<Route path="/resources/:resourceCode" element={page(ResourcePage)} />
```

## 4. Error boundary

There is nothing to add. `page()` in `app-routes.tsx` puts `PageBoundary` and the loading placeholder
around every page. A crash stays inside the page, "Try again" renders it again, and going to another
page recovers as well.

A boundary is for bugs. Errors of requests are shown by the component that made them; see the
`new-query-hook` skill.

## 5. Tests

The route is covered as soon as the page is in the list, in both languages: `arabic.test.tsx` fails when a word stays
English. A new endpoint needs an answer in `src/test/example-answers.ts` for that. Test the cards as the
`dashboard-card` skill says.
Then add the page to `PAGES` in `e2e/tests/smoke.spec.ts`, to `CARDS` in `e2e/tests/dashboard.spec.ts` and
to `PAGES` in `e2e/screenshots/pages.spec.ts`.

## Done when

- `pnpm check` passes.
- The page works in the browser in both themes and both languages, at 1280 and 768 pixels and at phone width.
