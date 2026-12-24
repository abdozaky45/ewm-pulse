import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export function SyncPage() {
  return (
    <>
      <PageHeader title="Sync" />
      <EmptyState message="This page has no content yet." />
    </>
  );
}
