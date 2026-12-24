import { SystemStatusPanel } from '@/features/system-status';
import { PageHeader } from '@/shared/ui/page-header';

import { SapStatusPanel } from '../components/sap-status-panel';

export function SyncPage() {
  return (
    <>
      <PageHeader title="Sync" />
      <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-2">
        <SystemStatusPanel />
        <SapStatusPanel />
      </div>
    </>
  );
}
