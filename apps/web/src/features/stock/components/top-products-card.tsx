import type { Filters } from '@/features/filters';
import { t } from '@/shared/i18n';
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
      title={t('products.title')}
      description={
        shownUnit ? t('products.descriptionInUnit', { unit: shownUnit }) : t('products.description')
      }
      emptyMessage={t('products.empty')}
      query={stock}
      isEmpty={(data) => !stockIn(data, unit)?.topProducts.length}
    >
      {(data) => (
        <Table aria-label={t('products.title')}>
          <TableHeader>
            <TableRow>
              <TableHead>{t('products.product')}</TableHead>
              <TableHead className="text-right">{t('products.quantity')}</TableHead>
              <TableHead className="text-right">{t('products.bins')}</TableHead>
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
