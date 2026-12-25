import { useFilters } from '@/features/filters';
import { useSearchParam } from '@/shared/hooks/use-search-param';
import { PageHeader } from '@/shared/ui/page-header';

import { BinUtilizationTile } from '../components/bin-utilization-tile';
import { StockTile } from '../components/stock-tile';
import { StockTrendCard } from '../components/stock-trend-card';
import { StorageTypeUtilizationCard } from '../components/storage-type-utilization-card';
import { TopProductsCard } from '../components/top-products-card';
import { UnitSelect } from '../components/unit-select';

export function StockPage() {
  const { warehouseCode, range } = useFilters();
  const [unit, setUnit] = useSearchParam('unit');
  const filters = { warehouseCode, range };

  return (
    <>
      <PageHeader
        title="Stock & Bins"
        description="How full the warehouse is, what is in it, and whether it gets more or less."
      />
      <div className="space-y-6">
        <UnitSelect {...filters} unit={unit} onChange={setUnit} />
        <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2">
          <BinUtilizationTile warehouseCode={warehouseCode} />
          <StockTile {...filters} unit={unit} />
        </section>
        <StockTrendCard {...filters} unit={unit} />
        <div className="grid gap-6 xl:grid-cols-2">
          <StorageTypeUtilizationCard warehouseCode={warehouseCode} />
          <TopProductsCard {...filters} unit={unit} />
        </div>
      </div>
    </>
  );
}
