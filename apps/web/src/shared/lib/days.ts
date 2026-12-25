/** Days without a time, written like `2026-03-18`. Whose day it is, is a question of the time zone. */

const DAY_MS = 24 * 60 * 60_000;

export function isDay(text: string): boolean {
  if (!/^\d{4}-\d\d-\d\d$/.test(text)) {
    return false;
  }
  const midnight = Date.parse(text);
  // JavaScript takes 30 February for 2 March.
  return !Number.isNaN(midnight) && toDay(midnight) === text;
}

export function addDays(day: string, count: number): string {
  return toDay(Date.parse(day) + count * DAY_MS);
}

/** How many days there are from one to another, counting both. */
export function countDays(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
}

/** Which day it is there now, on the clock of this computer. */
export function todayIn(timeZone: string): string {
  // The Canadian way to write a date is the one with the year first.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function toDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}
