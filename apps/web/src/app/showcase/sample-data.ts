/** Invented numbers for the showcase. Nothing here comes from a real warehouse. */

export interface DailyTasks {
  readonly day: string;
  readonly created: number;
  readonly confirmed: number | null;
}

export const dailyTasks: readonly DailyTasks[] = [
  { day: '2026-01-05', created: 412, confirmed: 398 },
  { day: '2026-01-06', created: 455, confirmed: 431 },
  { day: '2026-01-07', created: 438, confirmed: 446 },
  { day: '2026-01-08', created: 501, confirmed: 472 },
  { day: '2026-01-09', created: 487, confirmed: 490 },
  { day: '2026-01-10', created: 196, confirmed: null },
  { day: '2026-01-11', created: 158, confirmed: 171 },
  { day: '2026-01-12', created: 467, confirmed: 440 },
  { day: '2026-01-13', created: 522, confirmed: 509 },
  { day: '2026-01-14', created: 540, confirmed: 533 },
];

export interface StorageType {
  readonly name: string;
  readonly occupied: number;
  readonly empty: number;
}

export const storageTypes: readonly StorageType[] = [
  { name: 'High rack', occupied: 12_840, empty: 2_310 },
  { name: 'Bulk', occupied: 4_120, empty: 1_480 },
  { name: 'Fixed bins', occupied: 6_905, empty: 610 },
  { name: 'Staging', occupied: 730, empty: 920 },
];
