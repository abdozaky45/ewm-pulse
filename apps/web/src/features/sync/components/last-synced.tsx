import type { Schemas } from '@ewm-pulse/contracts';
import { TriangleAlertIcon } from 'lucide-react';
import { Link } from 'react-router';

import { formatAgo } from '@/shared/lib/format';

import { useSyncStatus } from '../api/use-sync-status';

/** For the header: how recent the newest data is, and whether something is wrong. `search` is what the link keeps. */
export function LastSynced({ search }: { search: string }) {
  const { data, isError } = useSyncStatus();
  if (!data && !isError) {
    return null;
  }

  // Before the data, because after a failed poll the data is what was true earlier.
  const { text, hasProblem } = isError
    ? { text: 'No sync status', hasProblem: true }
    : describe(data.entities);

  return (
    <Link
      to={{ pathname: '/sync', search }}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring flex items-center gap-1.5 rounded-md px-2 py-1 text-sm whitespace-nowrap outline-none focus-visible:ring-2"
    >
      {hasProblem && <TriangleAlertIcon aria-hidden className="text-warning size-4 shrink-0" />}
      {text}
      {hasProblem && !isError && <span className="sr-only">, with problems</span>}
    </Link>
  );
}

function describe(entities: readonly Schemas['EntitySyncStatusDto'][]) {
  // The API says how old the data is, so it doesn't matter when the clock of this computer is wrong.
  const lags = entities.flatMap(({ lagSeconds }) => (lagSeconds === null ? [] : [lagSeconds]));
  return {
    text: lags.length > 0 ? `Synced ${formatAgo(Math.min(...lags) * 1_000)}` : 'Not synced yet',
    hasProblem: entities.some(({ health }) => health === 'failed' || health === 'late'),
  };
}
