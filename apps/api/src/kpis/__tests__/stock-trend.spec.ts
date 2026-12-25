import { type StockHistory, trendOf } from '../domain/stock-trend';

const day = (warehouseCode: string, date: string, quantity: number, unit = 'PC') => ({
  warehouseCode,
  date,
  quantity,
  unit,
});
const stock = (warehouseCode: string, quantity: number, unit = 'PC') => ({
  warehouseCode,
  quantity,
  unit,
});

/** WH01 has both days before today. */
const HISTORY: StockHistory = {
  dates: ['03-16', '03-17', '03-18'],
  today: '03-18',
  daily: [day('WH01', '03-16', 10), day('WH01', '03-17', 20)],
  spans: [{ warehouseCode: 'WH01', firstDate: '03-01', lastDate: '03-17' }],
  current: [stock('WH01', 30)],
};
const quantities = (history: Partial<StockHistory>, unit = 'PC') =>
  trendOf(unit, { ...HISTORY, ...history }).map(({ quantity }) => quantity);

it('has the end of each day, and the present for today', () => {
  expect(trendOf('PC', HISTORY)).toEqual([
    { date: '03-16', quantity: 10, isFinal: true },
    { date: '03-17', quantity: 20, isFinal: true },
    { date: '03-18', quantity: 30, isFinal: false },
  ]);
});

it('adds up warehouses from the first day of each', () => {
  expect(
    quantities({
      daily: [...HISTORY.daily, day('WH02', '03-17', 5)],
      spans: [...HISTORY.spans, { warehouseCode: 'WH02', firstDate: '03-17', lastDate: '03-17' }],
      current: [stock('WH01', 30), stock('WH02', 6)],
    }),
  ).toEqual([10, 25, 36]);
});

describe('a day without the stock of a warehouse', () => {
  const both = {
    daily: [...HISTORY.daily, day('WH02', '03-16', 5)],
    spans: [...HISTORY.spans, { warehouseCode: 'WH02', firstDate: '03-16', lastDate: '03-16' }],
  };

  it('has no sum when that warehouse still has stock', () => {
    expect(quantities({ ...both, current: [stock('WH01', 30), stock('WH02', 5)] })).toEqual([
      15,
      null,
      35,
    ]);
  });

  it('has one when that warehouse has been empty since then', () => {
    expect(quantities({ ...both, current: [stock('WH01', 30)] })).toEqual([15, 20, 30]);
  });
});

it('knows nothing before the first day, but that there was none of a unit after it', () => {
  const spans = [{ warehouseCode: 'WH01', firstDate: '03-17', lastDate: '03-17' }];

  expect(quantities({ daily: [day('WH01', '03-17', 20)], spans })).toEqual([null, 20, 30]);
  expect(quantities({ daily: [day('WH01', '03-17', 20)], spans }, 'KG')).toEqual([null, 0, 0]);
});
