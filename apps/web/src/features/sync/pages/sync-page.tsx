import { SystemStatusPanel } from '@/features/system-status';
import { PageHeader } from '@/shared/ui/page-header';

import { SapStatusPanel } from '../components/sap-status-panel';
import { SyncRunsPanel } from '../components/sync-runs-panel';
import { SyncStatusPanel } from '../components/sync-status-panel';

export function SyncPage() {
  return (
    <>
      <PageHeader title="Sync" />
      <div className="grid max-w-6xl items-start gap-6 lg:grid-cols-2">
        <div className="min-w-0 lg:col-span-2">
          <SyncStatusPanel />
        </div>
        <SystemStatusPanel />
        <SapStatusPanel />
        <div className="min-w-0 lg:col-span-2">
          <SyncRunsPanel />
        </div>
      </div>
    </>
  );
}
