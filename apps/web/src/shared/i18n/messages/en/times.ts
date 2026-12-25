/** Times, durations and groups of durations. Only `shared/lib/format` uses them. */
export const times = {
  'time.withZone': '{time} {zone}',
  'time.titleWithZone': '{title} ({zone})',
  'time.justNow': 'just now',

  // Alone, such as how long something took.
  'duration.ms': '{count} ms',
  'duration.s': '{count} s',
  'duration.min': '{count} min',
  'duration.h': '{count} h',
  'duration.d': '{count} d',

  // As a part of one with two units, and on an axis.
  'duration.short.s': '{count} s',
  'duration.short.min': '{count} min',
  'duration.short.h': '{count} h',
  'duration.short.d': '{count} d',

  'group.hours.under': 'Under {count} h',
  'group.hours.between': '{from}–{count} h',
  'group.hours.over': '{count} h or more',
  'group.days.under': { one: 'Under {count} day', other: 'Under {count} days' },
  'group.days.between': '{from}–{count} days',
  'group.days.over': { one: '{count} day or more', other: '{count} days or more' },
} as const;
