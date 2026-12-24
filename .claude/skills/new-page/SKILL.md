---
name: new-page
description: Add a page to the web app in apps/web - feature folder, page component, lazy route, sidebar entry and error boundary. Use for every new screen or address in the dashboard.
---

# New page

The example to follow is the Sync page: `apps/web/src/features/sync/pages/sync-page.tsx`. All paths
below start at `apps/web/`.

## 1. Page component

A page belongs to a feature, a folder in `src/features/` named after its subject in kebab-case. Create
the folders you have a file for: `api/`, `components/`, `pages/`, `types/`.

```tsx
// src/features/resources/pages/resources-page.tsx
import { PageHeader } from '@/shared/ui/page-header';

export function ResourcesPage() {
  return (
    <>
      <PageHeader title="Resources" />
      {/* components of this feature */}
    </>
  );
}
```

- `PageHeader` renders the only `<h1>` and sets the title of the browser tab.
- A page only arranges components. Requests and logic go in the feature's `api/` and `components/`.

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
  label: 'Resources',
  icon: ForkliftIcon, // from lucide-react
  Component: lazyPage(async () => (await import('@/features/resources')).ResourcesPage),
},
```

- Keep the `import()` inside `lazyPage`, so the page gets its own chunk. A static import of the same
  feature anywhere in `src/app` would undo that.
- Use the label as the title of the page: `app-routes.test.tsx` opens every page in the list and looks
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

The route is covered as soon as the page is in the list. Test the components of the feature, next to
their files, as `src/features/system-status/components/system-status-panel.test.tsx` does.

## Done when

- `pnpm check` passes.
- The page works in the browser in both themes and at phone width.
