import { useFilters } from '@/features/filters';
import { PageHeader } from '@/shared/ui/page-header';

import { DeliveriesByDueDateCard } from '../components/deliveries-by-due-date-card';
import { DeliveriesByStatusCard } from '../components/deliveries-by-status-card';
import { OpenDeliveriesTiles } from '../components/open-deliveries-tiles';
import { OverdueDeliveriesCard } from '../components/overdue-deliveries-card';

export function DeliveriesPage() {
  const { warehouseCode } = useFilters();

  return (
    <>
      <PageHeader
        title="Deliveries"
        description="What still has to come in or go out, and what is late. All of it is about now, so the date range changes nothing here."
      />
      <div className="space-y-6">
        <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <OpenDeliveriesTiles warehouseCode={warehouseCode} />
        </section>
        <div className="grid gap-6 xl:grid-cols-2">
          <DeliveriesByStatusCard warehouseCode={warehouseCode} />
          <DeliveriesByDueDateCard warehouseCode={warehouseCode} />
          <div className="min-w-0 xl:col-span-2">
            <OverdueDeliveriesCard warehouseCode={warehouseCode} />
          </div>
        </div>
      </div>
    </>
  );
}
