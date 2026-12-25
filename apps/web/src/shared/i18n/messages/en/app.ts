/** The frame around the pages, and what is shown when a page is missing or broken. */
export const app = {
  'app.skipToContent': 'Skip to content',
  'app.navigation': 'Main',
  'app.openMenu': 'Open menu',
  'app.menuDescription': 'Pages of the dashboard',
  'app.useLightTheme': 'Use light theme',
  'app.useDarkTheme': 'Use dark theme',
  'app.close': 'Close',
  'app.notifications': 'Notifications',

  'page.overview': 'Overview',
  'page.warehouseTasks': 'Warehouse Tasks',
  'page.stock': 'Stock & Bins',
  'page.deliveries': 'Deliveries',
  'page.sync': 'Sync',
  'page.loading': 'Loading page',

  'notFound.title': 'Page not found',
  'notFound.description':
    'This address does not exist. The page may have moved, or the link may be wrong.',
  'notFound.toOverview': 'Go to the overview',

  'crash.title': 'Something went wrong',
  'crash.message': 'An unexpected error stopped this part of the app.',
  'loadFailed.title': 'This page could not be loaded',
  'loadFailed.message':
    'Check your connection. If a new version was just released, reloading gets it.',
  'loadFailed.reload': 'Reload',
} as const;
