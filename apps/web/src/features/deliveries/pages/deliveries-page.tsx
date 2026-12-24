import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export function DeliveriesPage() {
  return (
    <>
      <PageHeader title="Deliveries" />
      <EmptyState message="This page has no content yet." />
    </>
  );
}
