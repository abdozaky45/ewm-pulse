import type { ErrorDetail } from '../../shared/errors/app-error';
import { Errors } from '../../shared/errors/errors';
import { addDays, localTimeOf, startOfDay } from '../../shared/time/local-time';

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;
const MAX_DAYS = 366;

export const RANGE_PRESETS = ['today', 'last24Hours', 'last7Days', 'last30Days'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

/** From the first moment until just before the last one. */
export interface Period {
  readonly from: Date;
  readonly to: Date;
}

export interface TimeRange extends Period {
  /** Whose clocks say when a day begins. */
  readonly timeZone: string;
}

/** Or the first moment of a day, such as `2026-03-18`. When that is depends on the time zone. */
export type Moment = Date | string;

/** What somebody asked for. Either a preset, or a time to begin with. */
export interface RangeRequest {
  readonly preset?: RangePreset | undefined;
  readonly from?: Moment | undefined;
  readonly to?: Moment | undefined;
}

export interface RangeContext {
  readonly now: Date;
  readonly timeZone: string;
  readonly defaultPreset: RangePreset;
}

/**
 * Turns a request into two moments, of which none is in the future.
 *
 * @throws a validation error that names the wrong parameter.
 */
export function resolveRange(
  { preset, ...request }: RangeRequest,
  { now, timeZone, defaultPreset }: RangeContext,
): TimeRange {
  const from = momentOf(request.from, timeZone);
  const to = momentOf(request.to, timeZone);
  if (!from && !to) {
    return { from: startOf(preset ?? defaultPreset, now, timeZone), to: now, timeZone };
  }
  if (preset) {
    throw invalid('preset', 'eitherPresetOrRange', 'preset cannot be used with from or to');
  }
  if (!from) {
    throw invalid('from', 'isDefined', 'from is needed when there is a to');
  }
  if (from >= now) {
    throw invalid('from', 'isPast', 'from must be in the past');
  }
  if (to && from >= to) {
    throw invalid('from', 'isBeforeTo', 'from must be before to');
  }
  const range = { from, to: to && to < now ? to : now, timeZone };
  if (isLongerThan(range, MAX_DAYS)) {
    throw invalid('from', 'maxRange', `The range must not be longer than ${String(MAX_DAYS)} days`);
  }
  return range;
}

/** Allows for one hour more, which so many days have when the clocks go back in between. */
export function isLongerThan({ from, to }: Period, days: number): boolean {
  return to.getTime() - from.getTime() > days * DAY_MS + HOUR_MS;
}

export function invalid(path: string, code: string, message: string): Error {
  const detail: ErrorDetail = { path, code, message };
  return Errors.validation(undefined, { details: [detail] });
}

function momentOf(moment: Moment | undefined, timeZone: string): Date | undefined {
  return typeof moment === 'string' ? startOfDay(moment, timeZone) : moment;
}

function startOf(preset: RangePreset, now: Date, timeZone: string): Date {
  const { date: today } = localTimeOf(now, timeZone);
  switch (preset) {
    case 'today':
      return startOfDay(today, timeZone);
    case 'last24Hours':
      return new Date(now.getTime() - DAY_MS);
    // Whole days, of which today is the last one.
    case 'last7Days':
      return startOfDay(addDays(today, -6), timeZone);
    case 'last30Days':
      return startOfDay(addDays(today, -29), timeZone);
  }
}
