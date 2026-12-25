export const stock = {
  'stock.description':
    'How full the warehouse is, what is in it, and whether it gets more or less.',

  'stock.unit': 'Unit',
  'stock.unitHint': 'Different units can’t be added up.',

  'stock.binsInUse': 'Bins in use',
  'stock.binsWithStock': '{occupied} of {total} bins have stock in them',
  'stock.total': 'Total stock',
  'stock.inUnitNow': 'In {unit}, right now',
  'stock.none': 'There is no stock right now',

  'stockTrend.title': 'Total stock over time',
  'stockTrend.description': 'At the end of each day {period}. The axis does not begin at zero.',
  'stockTrend.descriptionInUnit':
    'In {unit}, at the end of each day {period}. The axis does not begin at zero.',
  'stockTrend.empty': 'We don’t know the stock {period}. The history begins with the first sync.',
  'stockTrend.stock': 'Stock',

  'utilization.title': 'Bin utilization by storage type',
  'utilization.description':
    'Right now, the areas with the most occupied bins first. It counts bins, not the space in them.',
  'utilization.empty': 'No storage bins have been synced yet.',
  'utilization.storageType': 'Storage type',
  'utilization.occupied': 'Occupied',
  'utilization.bins': 'Bins',
  'utilization.percent': 'Utilization',
  'utilization.binsOf': '{occupied} of {total}',

  'products.title': 'Top products',
  'products.description': 'Right now, by quantity.',
  'products.descriptionInUnit': 'Right now, by quantity in {unit}.',
  'products.empty': 'There is no stock right now.',
  'products.product': 'Product',
  'products.quantity': 'Quantity',
  'products.bins': 'Bins',
} as const;
