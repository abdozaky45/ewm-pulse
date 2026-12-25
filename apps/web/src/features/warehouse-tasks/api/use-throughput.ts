import type { Schemas } from '@ewm-pulse/contracts';
import { useQuery } from '@tanstack/react-query';

import { type Filters, toRangeQuery } from '@/features/filters';
import { api } from '@/shared/api/client';
import { LIVE_DATA } from '@/shared/api/live-data';

import { warehouseTasksKeys } from './warehouse-tasks.keys';

export interface ThroughputQuery extends Filters {
  readonly bucket: Schemas['BucketSize'];
}

/** `GET /api/v1/kpis/throughput` */
export function useThroughput({ warehouseCode, range, bucket }: ThroughputQuery) {
  return useQuery({
    ...LIVE_DATA,
    queryKey: warehouseTasksKeys.throughput({ warehouseCode, range, bucket }),
    queryFn: ({ signal }) =>
      api.get('/api/v1/kpis/throughput', {
        query: { warehouseCode, bucket, ...toRangeQuery(range) },
        signal,
      }),
  });
}
