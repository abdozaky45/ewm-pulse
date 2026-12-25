import type { Schemas } from '@ewm-pulse/contracts';
import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { cardNamed, describeCardStates, readTable, renderAt } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useBinUtilization } from '../api/use-bin-utilization';
import { BinUtilizationTile } from './bin-utilization-tile';
import { StorageTypeUtilizationCard } from './storage-type-utilization-card';

vi.mock('../api/use-bin-utilization');

type BinUtilization = Schemas['BinUtilizationDto'];

const DATA: BinUtilization = {
  ...FRESH,
  totalBins: 1_210,
  occupiedBins: 605,
  percent: 50,
  byStorageType: [
    {
      warehouseCode: 'WH01',
      storageTypeCode: 'BULK',
      totalBins: 800,
      occupiedBins: 200,
      percent: 25,
    },
    {
      warehouseCode: 'WH01',
      storageTypeCode: 'DOCK',
      totalBins: 0,
      occupiedBins: 0,
      percent: null,
    },
    {
      warehouseCode: 'WH02',
      storageTypeCode: 'BULK',
      totalBins: 410,
      occupiedBins: 405,
      percent: 98.8,
    },
  ],
};
const answer = (query: QueryStub<BinUtilization>) => {
  vi.mocked(useBinUtilization).mockReturnValue(query as ReturnType<typeof useBinUtilization>);
};

describeCardStates({
  title: 'Bins in use',
  card: <BinUtilizationTile warehouseCode={undefined} />,
  answer,
  data: DATA,
});
describeCardStates({
  title: 'Bin utilization by storage type',
  card: <StorageTypeUtilizationCard warehouseCode={undefined} />,
  answer,
  data: DATA,
  empty: {
    data: { ...DATA, totalBins: 0, occupiedBins: 0, percent: null, byStorageType: [] },
    message: 'No storage bins have been synced yet.',
  },
});

it('says how many bins have stock in them', () => {
  answer(loaded(DATA));
  renderAt(<BinUtilizationTile warehouseCode="WH01" />);

  expect(useBinUtilization).toHaveBeenCalledWith({ warehouseCode: 'WH01' });
  expect(cardNamed('Bins in use').getByText('50%')).toBeInTheDocument();
  expect(screen.getByText('605 of 1,210 bins have stock in them')).toBeInTheDocument();
});

it('has no percentage without bins', () => {
  answer(loaded({ ...DATA, totalBins: 0, occupiedBins: 0, percent: null }));
  renderAt(<BinUtilizationTile warehouseCode={undefined} />);

  expect(cardNamed('Bins in use').getByText('–')).toBeInTheDocument();
});

it('puts the areas with the most stock first, however full, and names the warehouse of each', async () => {
  const receiving = { storageTypeCode: '9010', totalBins: 1, occupiedBins: 1, percent: 100 };
  const byStorageType = [{ warehouseCode: 'WH01', ...receiving }, ...DATA.byStorageType];
  answer(loaded({ ...DATA, byStorageType }));
  renderAt(<StorageTypeUtilizationCard warehouseCode={undefined} />);

  expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    'WH02 · BULK98.8%405 of 410',
    'WH01 · BULK25%200 of 800',
    'WH01 · 9010100%1 of 1',
    'WH01 · DOCK–0 of 0',
  ]);
  expect(await readTable('Bin utilization by storage type')).toEqual([
    ['Storage type', 'Occupied', 'Bins', 'Utilization'],
    ['WH02 · BULK', '405', '410', '98.8%'],
    ['WH01 · BULK', '200', '800', '25%'],
    ['WH01 · 9010', '1', '1', '100%'],
    ['WH01 · DOCK', '0', '0', '–'],
  ]);
});

it('does not repeat the warehouse when there is only one', () => {
  answer(loaded(DATA));
  renderAt(<StorageTypeUtilizationCard warehouseCode="WH01" />);

  expect(screen.getAllByRole('listitem')[1]).toHaveTextContent(/^BULK/);
});
