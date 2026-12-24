import type { Schemas } from '@ewm-pulse/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

import { syncKeys } from './sync.keys';

/** `POST /api/v1/sync/trigger`. It succeeds when the sync is queued, not when it is done. */
export function useTriggerSync() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Schemas['TriggerSyncDto']) => api.post('/api/v1/sync/trigger', { body }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: syncKeys.status() }),
        queryClient.invalidateQueries({ queryKey: syncKeys.runs() }),
      ]),
  });
}
