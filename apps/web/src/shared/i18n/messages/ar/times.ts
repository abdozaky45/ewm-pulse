export const times = {
  'time.withZone': '{time} بتوقيت {zone}',
  'time.titleWithZone': '{title} (بتوقيت {zone})',
  'time.justNow': 'الآن',

  'duration.ms': '{count} مللي ثانية',
  'duration.s': {
    one: 'ثانية واحدة',
    two: 'ثانيتان',
    few: '{count} ثوانٍ',
    other: '{count} ثانية',
  },
  'duration.min': {
    one: 'دقيقة واحدة',
    two: 'دقيقتان',
    few: '{count} دقائق',
    other: '{count} دقيقة',
  },
  'duration.h': {
    one: 'ساعة واحدة',
    two: 'ساعتان',
    few: '{count} ساعات',
    other: '{count} ساعة',
  },
  'duration.d': {
    one: 'يوم واحد',
    two: 'يومان',
    few: '{count} أيام',
    many: '{count} يومًا',
    other: '{count} يوم',
  },

  'duration.short.s': '{count} ث',
  'duration.short.min': '{count} د',
  'duration.short.h': '{count} س',
  'duration.short.d': '{count} ي',

  // In words, because "1–4" can be read in both directions between Arabic words.
  'group.hours.under': {
    one: 'أقل من ساعة',
    two: 'أقل من ساعتين',
    few: 'أقل من {count} ساعات',
    other: 'أقل من {count} ساعة',
  },
  'group.hours.between': {
    few: 'من {from} إلى {count} ساعات',
    other: 'من {from} إلى {count} ساعة',
  },
  'group.hours.over': {
    one: 'ساعة أو أكثر',
    two: 'ساعتان أو أكثر',
    few: '{count} ساعات أو أكثر',
    other: '{count} ساعة أو أكثر',
  },
  'group.days.under': {
    one: 'أقل من يوم',
    two: 'أقل من يومين',
    few: 'أقل من {count} أيام',
    other: 'أقل من {count} يومًا',
  },
  'group.days.between': {
    few: 'من {from} إلى {count} أيام',
    other: 'من {from} إلى {count} يومًا',
  },
  'group.days.over': {
    one: 'يوم أو أكثر',
    two: 'يومان أو أكثر',
    few: '{count} أيام أو أكثر',
    other: '{count} يومًا أو أكثر',
  },
} as const;
