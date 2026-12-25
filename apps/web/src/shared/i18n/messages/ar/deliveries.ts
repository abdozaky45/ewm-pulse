export const deliveries = {
  'deliveries.description':
    'ما ينتظر الوصول أو الإرسال، وما تأخر منه. كل ما هنا عن هذه اللحظة، لذلك لا تغيّر الفترة الزمنية شيئًا.',

  'deliveries.inbound': 'الواردة',
  'deliveries.outbound': 'الصادرة',

  'deliveries.openInbound': 'الشحنات الواردة المفتوحة',
  'deliveries.openOutbound': 'الشحنات الصادرة المفتوحة',
  'deliveries.toPutAway': 'بانتظار التخزين',
  'deliveries.toSend': 'بانتظار الإرسال',
  'deliveries.overdueInbound': 'الشحنات الواردة المتأخرة',
  'deliveries.overdueOutbound': 'الشحنات الصادرة المتأخرة',
  'deliveries.shouldBeHere': 'كان يجب أن تصل',
  'deliveries.shouldHaveLeft': 'كان يجب أن تغادر',
  'deliveries.nothingLate': 'لا يوجد تأخير',
  'deliveries.noneOpen': 'لا توجد شحنات مفتوحة في هذه اللحظة.',

  'deliveriesByStatus.title': 'الشحنات المفتوحة حسب الحالة',
  'deliveriesByStatus.description': 'في هذه اللحظة، حسب ما إذا بدأ العمل عليها.',
  'deliveriesByStatus.status': 'الحالة',
  'deliveriesByStatus.notStarted': 'لم تبدأ',
  'deliveriesByStatus.partial': 'منجزة جزئيًا',
  'deliveriesByStatus.unknown': 'حالة غير معروفة',

  'deliveriesByDue.title': 'الشحنات المفتوحة حسب تاريخ الاستحقاق',
  'deliveriesByDue.description':
    'في هذه اللحظة. تستحق الواردة في موعد وصولها، والصادرة في موعد مغادرتها.',
  'deliveriesByDue.due': 'الاستحقاق',
  'deliveriesByDue.overdue': 'متأخرة',
  'deliveriesByDue.notDue': 'لم يحن موعدها',
  'deliveriesByDue.withoutDate': 'بلا تاريخ',

  'overdueByAge.title': 'الشحنات المتأخرة حسب مدة التأخير',
  'overdueByAge.description': 'في هذه اللحظة، حسب الوقت المنقضي منذ موعد استحقاقها.',
  'overdueByAge.empty': 'لا توجد شحنات متأخرة في هذه اللحظة.',
  'overdueByAge.overdueFor': 'مدة التأخير',
} as const;
