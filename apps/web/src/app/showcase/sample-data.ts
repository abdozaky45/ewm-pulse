/** Invented numbers for the showcase. Nothing here comes from a real warehouse. */
import { ApiError } from '@/shared/api/api-error';
import { formatNumber } from '@/shared/lib/format';
import type { CardQuery } from '@/shared/ui/data-card';
import type { FreshData } from '@/shared/ui/freshness';

export interface DailyTasks {
  readonly day: string;
  readonly created: number;
  readonly confirmed: number | null;
}

const dailyTasks: readonly DailyTasks[] = [
  { day: '2026-01-05', created: 412, confirmed: 398 },
  { day: '2026-01-06', created: 455, confirmed: 431 },
  { day: '2026-01-07', created: 438, confirmed: 446 },
  { day: '2026-01-08', created: 501, confirmed: 472 },
  { day: '2026-01-09', created: 487, confirmed: 490 },
  { day: '2026-01-10', created: 196, confirmed: null },
  // Between two gaps.
  { day: '2026-01-11', created: 158, confirmed: 171 },
  { day: '2026-01-12', created: 467, confirmed: null },
  { day: '2026-01-13', created: 522, confirmed: 509 },
  { day: '2026-01-14', created: 540, confirmed: 533 },
];

export interface StorageType {
  readonly key: string;
  readonly label: string;
  readonly percent: number | null;
  readonly detail: string;
  readonly occupied: number;
  readonly empty: number;
}

const storageTypes: readonly StorageType[] = [
  ['Fixed bins', 6_905, 610],
  ['High rack', 12_840, 2_310],
  ['Bulk', 4_120, 1_480],
  ['Staging', 730, 920],
  ['Planned', 0, 0],
].map(([label, occupied, empty]) => {
  const [full, free] = [Number(occupied), Number(empty)];
  const total = full + free;
  return {
    key: String(label),
    label: String(label),
    occupied: full,
    empty: free,
    percent: total === 0 ? null : (full / total) * 100,
    detail: total === 0 ? 'No bins' : `${formatNumber(full)} of ${formatNumber(total)} bins`,
  };
});

export interface Sample extends FreshData {
  readonly days: readonly DailyTasks[];
  readonly storageTypes: readonly StorageType[];
}

const sample: Sample = {
  asOf: '2026-01-14T14:05:00.000Z',
  stale: false,
  timeZone: 'Europe/Berlin',
  days: dailyTasks,
  storageTypes,
};

const refetch = () => undefined;
const loaded = (data: Sample): CardQuery<Sample> => ({
  data,
  error: null,
  refetch,
  isPlaceholderData: false,
});

/** The results of a query, one for each state that a card can be in. */
export const queries = {
  loaded: loaded(sample),
  stale: loaded({ ...sample, stale: true }),
  empty: loaded({ ...sample, days: [], storageTypes: [] }),
  notSynced: loaded({ ...sample, asOf: null, stale: true, days: [], storageTypes: [] }),
  updating: { ...loaded(sample), isPlaceholderData: true },
  loading: { ...loaded(sample), data: undefined },
  failed: {
    ...loaded(sample),
    data: undefined,
    error: new ApiError('Something went wrong on our side.', {
      code: 'INTERNAL_ERROR',
      status: 500,
      requestId: 'sample-request-id',
    }),
  },
} satisfies Record<string, CardQuery<Sample>>;
