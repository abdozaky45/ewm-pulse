export const errors = {
  'error.tryAgain': 'إعادة المحاولة',
  'error.requestId': 'معرّف الطلب:',
  'error.inApp': 'حدث خطأ ما في التطبيق.',

  'error.NETWORK_ERROR': 'لا يمكن الوصول إلى الخادم. تحقق من اتصالك.',
  'error.SERVER_UNAVAILABLE': 'الخادم غير متاح حاليًا. أعد المحاولة بعد لحظات.',
  'error.UNEXPECTED_RESPONSE': 'أرسل الخادم ردًا لا يفهمه التطبيق.',

  'error.INTERNAL_ERROR': 'حدث خطأ ما من جانبنا.',
  'error.VALIDATION_FAILED': 'بعض القيم غير صالحة.',
  'error.UNAUTHORIZED': 'سجّل الدخول للمتابعة.',
  'error.FORBIDDEN': 'غير مسموح لك بهذا الإجراء.',
  'error.NOT_FOUND': 'لا يوجد شيء هنا.',
  'error.CONFLICT': 'يتعارض هذا مع الحالة الراهنة.',
  'error.UNAVAILABLE': 'غير متاح حاليًا. أعد المحاولة لاحقًا.',
  'error.NOT_READY': 'الخادم ليس جاهزًا بعد. أعد المحاولة بعد لحظات.',

  'error.WAREHOUSE_NOT_FOUND': 'لا يوجد مستودع بهذا الرمز.',
  'error.SYNC_TRIGGER_DISABLED': 'لا يمكن بدء المزامنة يدويًا هنا.',
  'error.SYNC_INTERRUPTED': 'توقفت واجهة API قبل اكتمال العملية.',
  'error.QUEUE_UNAVAILABLE': 'لا يمكن الوصول إلى قائمة الانتظار. أعد المحاولة لاحقًا.',

  'error.SAP_UNREACHABLE': 'لا يمكن الوصول إلى SAP.',
  'error.SAP_TIMEOUT': 'لم يستجب SAP في الوقت المحدد.',
  'error.SAP_UNAVAILABLE': 'نظام SAP غير متاح حاليًا.',
  'error.SAP_TOO_MANY_REQUESTS': 'يتلقى SAP عددًا كبيرًا جدًا من الطلبات.',
  'error.SAP_ACCESS_DENIED': 'رفض SAP بيانات الدخول.',
  'error.SAP_SERVICE_NOT_FOUND': 'لا يوفّر SAP هذه الخدمة.',
  'error.SAP_REQUEST_REJECTED': 'رفض SAP الطلب.',
  'error.SAP_RESPONSE_INVALID': 'أرسل SAP ردًا غير مفهوم.',
  'error.SAP_NO_WAREHOUSES': 'لا توجد مستودعات متاحة لنا في SAP.',
} as const;
