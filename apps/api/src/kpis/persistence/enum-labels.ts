/**
 * What PostgreSQL calls `internal_movement` is `internalMovement` here. Prisma translates that by itself, but not in
 * raw queries.
 */
export function valuesByLabel<T extends string>(values: readonly T[]): ReadonlyMap<string, T> {
  return new Map(values.map((value) => [labelOf(value), value]));
}

export function labelOf(value: string): string {
  return value.replaceAll(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
