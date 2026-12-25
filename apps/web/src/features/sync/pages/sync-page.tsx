import { SystemStatusPanel } from '@/features/system-status';
import { PageHeader } from '@/shared/ui/page-header';

import { useTimeZone } from '../api/use-time-zone';
import { SapStatusPanel } from '../components/sap-status-panel';
import { SyncRunsPanel } from '../components/sync-runs-panel';
import { SyncStatusPanel } from '../components/sync-status-panel';

export function SyncPage() {
  const timeZone = useTimeZone();

  return (
    <>
      <PageHeader
        title="Sync"
        description="How recent the data is, and whether everything behind it works."
      />
      <div className="grid max-w-6xl items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 lg:col-span-2">
          <SyncStatusPanel />
        </div>
        <SystemStatusPanel timeZone={timeZone} />
        <SapStatusPanel timeZone={timeZone} />
        <div className="min-w-0 lg:col-span-2">
          <SyncRunsPanel timeZone={timeZone} />
        </div>
      </div>
    </>
  );
}
