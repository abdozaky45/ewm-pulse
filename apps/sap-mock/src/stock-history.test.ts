import { expect, it } from 'vitest';

import { createSapMock } from './server.ts';
import { stockHistoryOf } from './stock-history.ts';

const PATH =
  '/sap/opu/odata4/sap/api_whse_physstockprod/srvd_a2x/sap/whsephysicalstockproducts/0001/WarehousePhysicalStockProducts';

it('agrees with what the mock answers at the end of that day', async () => {
  const mock = createSapMock({
    seed: 7,
    size: 'small',
    now: () => new Date('2026-03-19T00:00:00Z'),
    maxPageSize: 10_000,
  });
  const answer = await mock.inject({ url: PATH });
  const { value } = answer.json<{ value: { EWMStockQuantityInBaseUnit: number }[] }>();
  const expected = value.reduce((sum, item) => sum + item.EWMStockQuantityInBaseUnit, 0);

  const history = stockHistoryOf({ seed: 7, size: 'small' }, ['2026-03-17', '2026-03-18']);
  const ofDay = history.filter(({ day }) => day === '2026-03-18');

  expect(expected).toBeGreaterThan(0);
  expect(ofDay.reduce((sum, { quantity }) => sum + quantity, 0)).toBe(expected);
  expect(new Set(history.map(({ day }) => day))).toEqual(new Set(['2026-03-17', '2026-03-18']));
});

it('has one line for each product in a storage type', () => {
  const history = stockHistoryOf({ seed: 7, size: 'small' }, ['2026-03-18']);
  const keys = history.map(({ warehouseCode, storageTypeCode, productCode }) =>
    [warehouseCode, storageTypeCode, productCode].join('/'),
  );

  expect(new Set(keys).size).toBe(keys.length);
  expect(history.every(({ binCount, quantity }) => binCount > 0 && quantity > 0)).toBe(true);
});
