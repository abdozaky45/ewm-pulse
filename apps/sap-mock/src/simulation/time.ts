/** Every time in the simulation is in milliseconds since 1970, and every day is a day in UTC. */
export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Days since 1970. */
export function dayOf(time: number): number {
  return Math.floor(time / DAY);
}

export function startOf(day: number): number {
  return day * DAY;
}

/** SAP reports whole seconds. */
export function wholeSecond(time: number): number {
  return Math.floor(time / 1000) * 1000;
}

/** 0 is Sunday. 1 January 1970 was a Thursday. */
export function weekdayOf(day: number): number {
  return (day + 4) % 7;
}
