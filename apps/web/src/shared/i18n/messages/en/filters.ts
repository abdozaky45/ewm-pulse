/** The filters in the header, and how a card names the time that it is about. */
export const filters = {
  'filters.label': 'Filters',
  'filters.warehouse': 'Warehouse',
  'filters.warehouseIs': 'Warehouse: {warehouse}',
  'filters.allWarehouses': 'All warehouses',
  'filters.warehouseNotFound': '{code} (not found)',
  'filters.warehousesFailed': 'The warehouses could not be loaded',
  'filters.range': 'Date range',
  'filters.rangeIs': 'Date range: {range}',
  'filters.firstDay': 'First day',
  'filters.lastDay': 'Last day',
  'filters.daysIn': 'Days in {zone}',
  'filters.apply': 'Apply',

  'filters.dayMissing': 'Choose a first and a last day.',
  'filters.wrongOrder': 'The first day must not be after the last one.',
  'filters.tooLong': 'Choose at most {count} days.',
  'filters.inFuture': 'The first day is in the future.',

  // For a button or a heading.
  'unusedFilter.onlyNow':
    'This page shows what is open right now, so the date range changes nothing here.',
  'unusedFilter.syncAllWarehouses':
    'The sync is always about all warehouses, so the choice of one changes nothing here.',
  'unusedFilter.syncLast30Days':
    'This page always shows the sync as it is now, and what it did in the last 30 days.',

  'range.today': 'Today',
  'range.last7Days': 'Last 7 days',
  'range.last30Days': 'Last 30 days',

  // For the end of a sentence, such as "No task was confirmed in the last 7 days".
  'period.today': 'today',
  'period.last7Days': 'in the last 7 days',
  'period.last30Days': 'in the last 30 days',
  'period.day': 'on {day}',
  'period.days': 'between {from} and {to}',
} as const;
