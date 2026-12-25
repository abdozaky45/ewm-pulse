import type { Schemas } from '@ewm-pulse/contracts';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Filters } from '@/features/filters';
import { cardNamed, describeCardStates, readTable, renderAt, rowsOf } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useStock } from '../api/use-stock';
import { StockTile } from './stock-tile';
import { StockTrendCard } from './stock-trend-card';
import { TopProductsCard } from './top-products-card';
import { UnitSelect } from './unit-select';

vi.mock('../api/use-stock');

type Stock = Schemas['StockDto'];

const PIECES: Schemas['StockInUnitDto'] = {
  unit: 'PC',
  quantity: 159_878,
  topProducts: [
    { productCode: 'BOLT', quantity: 4_370, binCount: 26 },
    { productCode: 'NUT', quantity: 12.5, binCount: 1 },
  ],
  byStorageType: [],
  trend: [
    { date: '2026-03-17', quantity: null, isFinal: true },
    { date: '2026-03-18', quantity: 159_878, isFinal: false },
  ],
};
const DATA: Stock = {
  ...FRESH,
  range: { from: '2026-03-16T23:00:00.000Z', to: '2026-03-18T12:00:00.000Z', timeZone: 'UTC' },
  units: [
    PIECES,
    {
      unit: 'KG',
      quantity: 75,
      topProducts: [{ productCode: 'SAND', quantity: 75, binCount: 2 }],
      byStorageType: [],
      trend: [],
    },
  ],
};
const NO_STOCK: Stock = { ...DATA, units: [] };
const FILTERS: Filters = { warehouseCode: 'WH01', range: { preset: 'last7Days' } };
const answer = (query: QueryStub<Stock>) => {
  vi.mocked(useStock).mockReturnValue(query as ReturnType<typeof useStock>);
};

describeCardStates({
  title: 'Total stock',
  card: <StockTile {...FILTERS} unit={null} />,
  answer,
  data: DATA,
  empty: { data: NO_STOCK, message: 'There is no stock right now' },
});
describeCardStates({
  title: 'Total stock over time',
  card: <StockTrendCard {...FILTERS} unit={null} />,
  answer,
  data: DATA,
  empty: {
    data: {
      ...DATA,
      units: [{ ...PIECES, trend: [{ date: '2026-03-18', quantity: null, isFinal: false }] }],
    },
    message: /^We don’t know the stock in the last 7 days\./,
  },
});
describeCardStates({
  title: 'Top products',
  card: <TopProductsCard {...FILTERS} unit={null} />,
  answer,
  data: DATA,
  empty: { data: NO_STOCK, message: 'There is no stock right now.' },
});

it('shows the stock in the most used unit', async () => {
  answer(loaded(DATA));
  renderAt(
    <>
      <StockTile {...FILTERS} unit={null} />
      <StockTrendCard {...FILTERS} unit={null} />
      <TopProductsCard {...FILTERS} unit={null} />
    </>,
  );

  expect(useStock).toHaveBeenCalledWith(FILTERS);
  expect(cardNamed('Total stock').getByText('159,878')).toBeInTheDocument();
  expect(cardNamed('Total stock').getByText('In PC, right now')).toBeInTheDocument();
  expect(await readTable('Total stock over time')).toEqual([
    ['Day (Europe/Berlin)', 'Stock'],
    ['Tue, Mar 17', '–'],
    ['Wed, Mar 18', '159,878'],
  ]);
  expect(rowsOf('Top products')).toEqual([
    ['Product', 'Quantity', 'Bins'],
    ['BOLT', '4,370', '26'],
    ['NUT', '12.5', '1'],
  ]);
});

it('shows it in another unit', () => {
  answer(loaded(DATA));
  renderAt(
    <>
      <StockTile {...FILTERS} unit="KG" />
      <TopProductsCard {...FILTERS} unit="KG" />
    </>,
  );

  expect(cardNamed('Total stock').getByText('75')).toBeInTheDocument();
  expect(cardNamed('Top products').getByText('Right now, by quantity in KG.')).toBeInTheDocument();
  expect(rowsOf('Top products')[1]).toEqual(['SAND', '75', '2']);
});

it('lets one choose the unit, when there are several', async () => {
  const onChange = vi.fn();
  answer(loaded(DATA));
  // A unit that is not there (any more) counts as no choice.
  renderAt(<UnitSelect {...FILTERS} unit="L" onChange={onChange} />);

  const select = screen.getByRole('combobox', { name: 'Unit' });
  expect(select).toHaveValue('PC');
  await userEvent.selectOptions(select, 'KG');
  expect(onChange).toHaveBeenCalledWith('KG');
});

it('has no choice of one unit', () => {
  answer(loaded({ ...DATA, units: [PIECES] }));
  renderAt(<UnitSelect {...FILTERS} unit={null} onChange={vi.fn()} />);

  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
});
