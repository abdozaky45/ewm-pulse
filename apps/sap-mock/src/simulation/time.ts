import type { Random } from './random.ts';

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

/**
 * When something is planned, in steps of 15 minutes from the start of the day. Most of it is in the given
 * hours, and the rest at any time of the day, so that there is always work in progress.
 */
export function timeOfDay(random: Random, from: number, until: number): number {
  const [first, last] = random.chance(0.5) ? [0, 95] : [from * 4, until * 4];
  return random.integer(first, last) * 15 * MINUTE;
}

/** 0 is Sunday. 1 January 1970 was a Thursday. */
export function weekdayOf(day: number): number {
  return (day + 4) % 7;
}
