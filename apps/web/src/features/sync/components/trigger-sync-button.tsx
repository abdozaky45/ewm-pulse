import { RefreshCwIcon } from 'lucide-react';
import { cn } from 'cn';
import { useEffect } from 'react';

import { Button } from '@/shared/ui/button';

import { useTriggerSync } from '../api/use-trigger-sync';

/** After that, the status of the data says more. */
const SHOW_ANSWER_FOR_MS = 5_000;

/** Syncs everything now. A failure is shown by the mutation cache. */
export function TriggerSyncButton() {
  const { mutate, isPending, data, reset } = useTriggerSync();

  useEffect(() => {
    const timer = data && setTimeout(reset, SHOW_ANSWER_FOR_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [data, reset]);

  return (
    <div className="flex items-center gap-3">
      <p role="status" className="text-muted-foreground text-sm">
        {data && (data.queued.length > 0 ? 'Started' : 'Already on its way')}
      </p>
      <Button
        size="sm"
        disabled={isPending}
        onClick={() => {
          mutate({ mode: 'delta' });
        }}
      >
        <RefreshCwIcon
          aria-hidden
          className={cn(isPending && 'animate-spin motion-reduce:animate-none')}
        />
        Sync now
      </Button>
    </div>
  );
}
