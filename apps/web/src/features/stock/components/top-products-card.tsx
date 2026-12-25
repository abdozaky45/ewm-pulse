import type { Filters } from '@/features/filters';
import { formatNumber } from '@/shared/lib/format';
import { DataCard } from '@/shared/ui/data-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';

import { useStock } from '../api/use-stock';
import { stockIn } from '../lib/stock-unit';

interface TopProductsCardProps extends Filters {
  unit: string | null;
}

/** What there is most of. */
export function TopProductsCard({ unit, ...filters }: TopProductsCardProps) {
  const stock = useStock(filters);
  const shownUnit = stock.data && stockIn(stock.data, unit)?.unit;

  return (
    <DataCard
      title="Top products"
      description={
        shownUnit ? `Right now, by quantity in ${shownUnit}.` : 'Right now, by quantity.'
      }
      emptyMessage="There is no stock right now."
      query={stock}
      isEmpty={(data) => !stockIn(data, unit)?.topProducts.length}
    >
      {(data) => (
        <Table aria-label="Top products">
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Bins</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stockIn(data, unit)?.topProducts.map(({ productCode, quantity, binCount }) => (
              <TableRow key={productCode}>
                <TableCell className="font-medium">{productCode}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(quantity)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(binCount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </DataCard>
  );
}
