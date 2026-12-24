import { SystemStatusPanel } from '@/features/system-status';
import { PageHeader } from '@/shared/ui/page-header';

export function SyncPage() {
  return (
    <>
      <PageHeader title="Sync" />
      <div className="max-w-xl">
        <SystemStatusPanel />
      </div>
    </>
  );
}
