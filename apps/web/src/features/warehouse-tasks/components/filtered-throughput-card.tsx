import type { Schemas } from '@ewm-pulse/contracts';

import { type Filters, lengthOf, MAX_DAYS_HOURLY } from '@/features/filters';
import { useSearchParam } from '@/shared/hooks/use-search-param';
import { t } from '@/shared/i18n';
import { SegmentedControl } from '@/shared/ui/segmented-control';

import { ThroughputCard } from './throughput-card';

type BucketSize = Schemas['BucketSize'];

/** Up to here, a bar per day would say little. */
const HOURLY_BY_DEFAULT_DAYS = 2;

/** The throughput in the chosen time, per hour or per day. */
export function FilteredThroughputCard(filters: Filters) {
  const [chosen, setChosen] = useSearchParam('bucket');
  const length = lengthOf(filters.range);
  const isHourlyPossible = length <= MAX_DAYS_HOURLY;
  const bucket = bucketFor(chosen, length);

  return (
    <ThroughputCard
      {...filters}
      bucket={bucket}
      hint={isHourlyPossible ? undefined : t('throughput.hoursLimit', { count: MAX_DAYS_HOURLY })}
      action={
        <SegmentedControl<BucketSize>
          label={t('throughput.oneBarPer')}
          value={bucket}
          options={[
            { value: 'hour', label: t('throughput.hourly'), isDisabled: !isHourlyPossible },
            { value: 'day', label: t('throughput.daily') },
          ]}
          onChange={setChosen}
        />
      }
    />
  );
}

/** What the user wants, if it is possible, or what makes sense. */
function bucketFor(chosen: string | null, length: number): BucketSize {
  if (length > MAX_DAYS_HOURLY || chosen === 'day') {
    return 'day';
  }
  return chosen === 'hour' || length <= HOURLY_BY_DEFAULT_DAYS ? 'hour' : 'day';
}
