export const filters = {
  'filters.label': 'عوامل التصفية',
  'filters.warehouse': 'المستودع',
  'filters.warehouseIs': 'المستودع: {warehouse}',
  'filters.allWarehouses': 'كل المستودعات',
  'filters.warehouseNotFound': '{code} (غير موجود)',
  'filters.warehousesFailed': 'تعذّر تحميل المستودعات',
  'filters.range': 'الفترة الزمنية',
  'filters.rangeIs': 'الفترة الزمنية: {range}',
  'filters.firstDay': 'أول يوم',
  'filters.lastDay': 'آخر يوم',
  'filters.daysIn': 'الأيام بتوقيت {zone}',
  'filters.apply': 'تطبيق',

  'filters.dayMissing': 'اختر أول يوم وآخر يوم.',
  'filters.wrongOrder': 'يجب ألا يكون أول يوم بعد آخر يوم.',
  'filters.tooLong': {
    one: 'اختر يومًا واحدًا على الأكثر.',
    two: 'اختر يومين على الأكثر.',
    few: 'اختر {count} أيام على الأكثر.',
    many: 'اختر {count} يومًا على الأكثر.',
    other: 'اختر {count} يوم على الأكثر.',
  },
  'filters.inFuture': 'أول يوم يقع في المستقبل.',

  'unusedFilter.onlyNow':
    'تعرض هذه الصفحة ما هو مفتوح في هذه اللحظة، لذلك لا تؤثر فيها الفترة الزمنية.',
  'unusedFilter.syncAllWarehouses':
    'تشمل المزامنة كل المستودعات دائمًا، لذلك لا يؤثر اختيار أحدها في هذه الصفحة.',
  'unusedFilter.syncLast30Days':
    'تعرض هذه الصفحة دائمًا حالة المزامنة الآن، وما أنجزته خلال آخر 30 يومًا.',

  'range.today': 'اليوم',
  'range.last7Days': 'آخر 7 أيام',
  'range.last30Days': 'آخر 30 يومًا',

  'period.today': 'اليوم',
  'period.last7Days': 'خلال آخر 7 أيام',
  'period.last30Days': 'خلال آخر 30 يومًا',
  'period.day': 'في {day}',
  'period.days': 'بين {from} و{to}',
} as const;
