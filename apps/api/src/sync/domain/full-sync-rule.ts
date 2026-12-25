import { addDays, localTimeOf, type Weekday, weekdayOf } from '../../shared/time/local-time';

/** Whether everything has to be read again, although SAP can tell what has changed. */
export type FullSyncRule = (lastFullSyncAt: Date, now: Date) => boolean;

export interface FullSyncSchedule {
  readonly weekdays: readonly Weekday[];
  /** From 0 to 23. */
  readonly hour: number;
  readonly timeZone: string;
}

export function afterAtMost(ms: number): FullSyncRule {
  return (lastFullSyncAt, now) => now.getTime() - lastFullSyncAt.getTime() >= ms;
}

/**
 * At an hour of some weekdays. Whoever asks at any time after it gets the same answer, so a turn that was missed
 * is made up for by the next run.
 */
export function onSchedule(schedule: FullSyncSchedule): FullSyncRule {
  return (lastFullSyncAt, now) => latestTurn(lastFullSyncAt, schedule) < latestTurn(now, schedule);
}

/**
 * The date of the latest turn. Comparing dates and hours on the clock, and not moments, also works on the days on
 * which an hour is missing or comes twice.
 */
function latestTurn(time: Date, { weekdays, hour, timeZone }: FullSyncSchedule): string {
  const local = localTimeOf(time, timeZone);
  let date = local.hour >= hour ? local.date : addDays(local.date, -1);
  while (!weekdays.includes(weekdayOf(date))) {
    date = addDays(date, -1);
  }
  return date;
}
