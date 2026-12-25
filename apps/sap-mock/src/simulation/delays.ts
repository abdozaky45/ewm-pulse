import type { Random } from './random.ts';

/** The most that a delivery can be late. */
export const MAX_DAYS_LATE = 9;
/** The most between its first and its last item. After that, the goods of the first ones have to leave again. */
const MAX_DAYS_APART = 4;
const LATE = 0.12;

/**
 * How many days each item of a delivery is late. Usually none is. Of the others, half are late as a whole, and of
 * half only the last items are, so that the delivery is partly done for a while. Most delays are short.
 */
export function daysLate(random: Random, itemCount: number): number[] {
  if (!random.chance(LATE)) {
    return Array.from({ length: itemCount }, () => 0);
  }
  const days = Math.ceil(random.between(0, 1) ** 2 * MAX_DAYS_LATE);
  const onTime = itemCount > 1 && random.chance(0.5) ? random.integer(1, itemCount - 1) : 0;

  return Array.from({ length: itemCount }, (_, index) => {
    if (onTime === 0) {
      return days;
    }
    return index < onTime ? 0 : Math.min(days, MAX_DAYS_APART);
  });
}
