export const stock = {
  'stock.description': 'مدى امتلاء المستودع، وما يوجد فيه، وهل يزيد المخزون أم ينقص.',

  'stock.unit': 'الوحدة',
  'stock.unitHint': 'لا يمكن جمع وحدات مختلفة.',

  'stock.binsInUse': 'نسبة إشغال الخانات',
  'stock.binsWithStock': 'الخانات التي بها مخزون: {occupied} من {total}',
  'stock.total': 'إجمالي المخزون',
  'stock.inUnitNow': 'بوحدة {unit}، في هذه اللحظة',
  'stock.none': 'لا يوجد مخزون في هذه اللحظة',

  'stockTrend.title': 'إجمالي المخزون عبر الزمن',
  'stockTrend.description': 'في نهاية كل يوم {period}. لا يبدأ المحور من الصفر.',
  'stockTrend.descriptionInUnit':
    'بوحدة {unit}، في نهاية كل يوم {period}. لا يبدأ المحور من الصفر.',
  'stockTrend.empty': 'المخزون {period} غير معروف. يبدأ السجل مع أول مزامنة.',
  'stockTrend.stock': 'المخزون',

  'utilization.title': 'إشغال الخانات حسب نوع التخزين',
  'utilization.description':
    'في هذه اللحظة، بدءًا بالمناطق التي بها أكبر عدد من الخانات المشغولة. يُحسب عدد الخانات، لا المساحة داخلها.',
  'utilization.empty': 'لم تتم مزامنة أي خانات تخزين بعد.',
  'utilization.storageType': 'نوع التخزين',
  'utilization.occupied': 'المشغولة',
  'utilization.bins': 'الخانات',
  'utilization.percent': 'نسبة الإشغال',
  'utilization.binsOf': '{occupied} من {total}',

  'products.title': 'المنتجات الأكثر توفرًا',
  'products.description': 'في هذه اللحظة، حسب الكمية.',
  'products.descriptionInUnit': 'في هذه اللحظة، حسب الكمية بوحدة {unit}.',
  'products.empty': 'لا يوجد مخزون في هذه اللحظة.',
  'products.product': 'المنتج',
  'products.quantity': 'الكمية',
  'products.bins': 'الخانات',
} as const;
