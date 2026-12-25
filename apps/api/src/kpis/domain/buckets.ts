import { daysBetween, startOfHour } from '../../shared/time/local-time';
import { invalid, isLongerThan, type TimeRange } from './time-range';

const HOUR_MS = 60 * 60_000;
/** Up to this length, hours say more than days. */
const DAYS_IN_HOURS = 2;
const MAX_DAYS_IN_HOURS = 14;

export const BUCKET_SIZES = ['hour', 'day'] as const;
export type BucketSize = (typeof BUCKET_SIZES)[number];

/** Part of a range, for one number. The range can cut the first and the last one short. */
export interface Bucket {
  readonly startsAt: Date;
  /** Not part of it. */
  readonly endsAt: Date;
}

/** @throws a validation error when there would be too many hours to look at. */
export function chooseBucketSize(range: TimeRange, wanted?: BucketSize): BucketSize {
  if (wanted === 'hour' && isLongerThan(range, MAX_DAYS_IN_HOURS)) {
    throw invalid(
      'bucket',
      'maxHourlyRange',
      `With hours, the range must not be longer than ${String(MAX_DAYS_IN_HOURS)} days`,
    );
  }
  return wanted ?? (isLongerThan(range, DAYS_IN_HOURS) ? 'day' : 'hour');
}

/** Cuts a range at every full hour or midnight on the clock, without a gap. */
export function bucketsOf(range: TimeRange, size: BucketSize): Bucket[] {
  const whole = size === 'day' ? daysBetween(range.from, range.to, range.timeZone) : hours(range);
  return whole.map(({ startsAt, endsAt }) => ({
    startsAt: startsAt < range.from ? range.from : startsAt,
    endsAt: endsAt > range.to ? range.to : endsAt,
  }));
}

function hours({ from, to, timeZone }: TimeRange): Bucket[] {
  const buckets: Bucket[] = [];
  let startsAt = startOfHour(from, timeZone);
  while (startsAt < to) {
    const endsAt = new Date(startsAt.getTime() + HOUR_MS);
    buckets.push({ startsAt, endsAt });
    startsAt = endsAt;
  }
  return buckets;
}
