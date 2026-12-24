import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export function WarehouseTasksPage() {
  return (
    <>
      <PageHeader title="Warehouse Tasks" />
      <EmptyState message="This page has no content yet." />
    </>
  );
}
