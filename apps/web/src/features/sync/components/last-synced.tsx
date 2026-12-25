import type { Schemas } from '@ewm-pulse/contracts';
import { TriangleAlertIcon } from 'lucide-react';
import { Link } from 'react-router';

import { formatAgo, formatDateTimeWithSeconds, zoneName } from '@/shared/lib/format';

import { useSyncStatus } from '../api/use-sync-status';
import { useTimeZone } from '../api/use-time-zone';

/**
 * For the header: how recent the newest data is, whether something is wrong, and what every time on the page is in.
 * `search` is what the link keeps.
 */
export function LastSynced({ search }: { search: string }) {
  const { data, isError } = useSyncStatus();
  const timeZone = useTimeZone();
  if (!data && !isError) {
    return null;
  }

  // Before the data, because after a failed poll the data is what was true earlier.
  const { text, title, hasProblem } = isError
    ? { text: 'No sync status', title: undefined, hasProblem: true }
    : describe(data);

  return (
    <div className="px-2 text-end whitespace-nowrap">
      <Link
        to={{ pathname: '/sync', search }}
        title={title}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex items-center justify-end gap-1.5 rounded-md text-sm leading-tight outline-none focus-visible:ring-2"
      >
        {hasProblem && <TriangleAlertIcon aria-hidden className="text-warning size-4 shrink-0" />}
        {text}
        {hasProblem && !isError && <span className="sr-only">, with problems</span>}
      </Link>
      <p className="text-muted-foreground text-xs">All times in {zoneName(timeZone)}</p>
    </div>
  );
}

function describe({ entities, timeZone }: Schemas['SyncStatusDto']) {
  // The API says how old the data is, so it doesn't matter when the clock of this computer is wrong.
  const newest = entities
    .flatMap(({ lagSeconds, lastSuccessAt }) =>
      lagSeconds === null || lastSuccessAt === null ? [] : [{ lagSeconds, lastSuccessAt }],
    )
    .toSorted((a, b) => a.lagSeconds - b.lagSeconds)[0];
  return {
    text: newest ? `Synced ${formatAgo(newest.lagSeconds * 1_000)}` : 'Not synced yet',
    title: newest && formatDateTimeWithSeconds(newest.lastSuccessAt, timeZone),
    hasProblem: entities.some(({ health }) => health === 'failed' || health === 'late'),
  };
}
