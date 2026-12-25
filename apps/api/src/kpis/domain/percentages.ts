/** @returns `null` when there is no whole. */
export function percentOf(part: number, whole: number): number | null {
  return whole === 0 ? null : oneDecimal((part / whole) * 100);
}

/** @returns `null` when there was nothing before, because no percentage leads from nothing to something. */
export function changePercent(current: number, previous: number): number | null {
  return percentOf(current - previous, previous);
}

function oneDecimal(value: number): number {
  // The sum turns -0 into 0.
  return Math.round(value * 10) / 10 + 0;
}
