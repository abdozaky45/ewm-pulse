/** What all cards, charts and tables share. */
export const cards = {
  'card.asOf': 'As of {time}',
  'card.stale': 'Stale',
  'card.staleHint': 'The last sync is longer ago than it should be. The Sync page says why.',
  'card.neverSynced': 'Not synced yet',
  'card.notAllSynced': 'Not all of the data for this has been synced yet.',
  'card.empty': 'No data for this period.',
  'card.loading': 'Loading {title}',
  'card.failed': 'Could not load “{title}”',
  'card.scrollable': '{title}, scrollable',
  'card.keyFigures': 'Key figures',
  'card.viewAsTable': 'View as table',
  'card.viewAsChart': 'View as chart',

  'tile.failed': 'Could not load this number',
  'tile.nothingToCompare': 'Nothing to compare with',

  'chart.legend': 'Legend',
  'chart.total': 'Total',
  'chart.day': 'Day',
  'chart.hour': 'Hour',
  'chart.bar': 'bar chart',
  'chart.stackedBar': 'stacked bar chart',
  'chart.line': 'line chart',
  'chart.described': '{title}: {kind} with {count} positions, from {first} to {last}.',
  'chart.describedOne': '{title}: {kind} for {position}.',

  'pager.label': 'Pages of {list}',
  'pager.position': 'Page {page} of {pages}',
  'pager.previous': 'Previous',
  'pager.next': 'Next',
} as const;
