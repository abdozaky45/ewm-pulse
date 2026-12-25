import { ClockAlertIcon } from 'lucide-react';

import { t } from '@/shared/i18n';

import { formatDateTime, formatDateTimeWithSeconds } from '../lib/format';
import { Badge } from './badge';

/** What every KPI says about its data. */
export interface FreshData {
  /** The data is at least as recent as this. `null` when some of it was never synced. */
  readonly asOf: string | null;
  /** Whether that is longer ago than it should be. */
  readonly stale: boolean;
  /** Whose clocks to show times on. */
  readonly timeZone: string;
}

/**
 * How recent the data of a card is, and a warning when that is too long ago. A time instead of "5 min ago", because
 * the clock of this computer can be wrong.
 */
export function Freshness({ asOf, stale, timeZone }: FreshData) {
  return (
    <div className="text-muted-foreground flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      {asOf === null ? (
        <span>{t('card.neverSynced')}</span>
      ) : (
        <time dateTime={asOf} title={formatDateTimeWithSeconds(asOf, timeZone)}>
          {t('card.asOf', { time: formatDateTime(asOf, timeZone) })}
        </time>
      )}
      {stale && (
        <Badge
          icon={ClockAlertIcon}
          iconClassName="text-warning"
          label={t('card.stale')}
          title={t('card.staleHint')}
        />
      )}
    </div>
  );
}
