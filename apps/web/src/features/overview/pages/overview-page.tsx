import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" />
      <EmptyState message="This page has no content yet." />
    </>
  );
}
