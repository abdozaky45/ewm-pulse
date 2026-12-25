/**
 * Groups by age, given by the ages at which the next one begins: `[1, 4]` makes three groups, from 0 to 1, from 1 to
 * 4, and from 4 on. Whoever is exactly 1 belongs to the second one.
 */
export type AgeLimits = readonly number[];

/** Of open tasks, in hours. */
export const TASK_AGE_LIMITS: AgeLimits = [1, 4, 24];
/** Of overdue deliveries, in days since they were planned. */
export const OVERDUE_LIMITS: AgeLimits = [1, 3, 7];

export interface AgeGroup {
  readonly from: number;
  /** Not part of it. `null` for the last group, which has no end. */
  readonly to: number | null;
}

export function ageGroupsOf(limits: AgeLimits): AgeGroup[] {
  return [0, ...limits].map((from, index) => ({ from, to: limits[index] ?? null }));
}
