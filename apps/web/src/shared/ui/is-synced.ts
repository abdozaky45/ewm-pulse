import type { FreshData } from './freshness';

/** Whether the numbers can be trusted at all. Before the first sync is complete, they are zero or too small. */
export function isSynced({ asOf }: Pick<FreshData, 'asOf'>): boolean {
  return asOf !== null;
}
