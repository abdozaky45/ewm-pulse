import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

export function StockPage() {
  return (
    <>
      <PageHeader title="Stock & Bins" />
      <EmptyState message="This page has no content yet." />
    </>
  );
}
