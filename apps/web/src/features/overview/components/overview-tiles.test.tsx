import type { Schemas } from '@ewm-pulse/contracts';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Filters } from '@/features/filters';
import { cardNamed, describeCardStates, renderAt } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useOverview } from '../api/use-overview';
import { OverviewTiles } from './overview-tiles';

vi.mock('../api/use-overview');

type Overview = Schemas['OverviewDto'];

const DATA: Overview = {
  ...FRESH,
  range: { from: '2026-03-11T23:00:00.000Z', to: '2026-03-18T12:00:00.000Z', timeZone: 'UTC' },
  openTasks: {
    total: 15,
    byType: {
      putaway: 1,
      picking: 14,
      internalMovement: 0,
      physicalInventory: 0,
      postingChange: 0,
      unknown: 0,
    },
  },
  tasksConfirmedToday: 9,
  throughput: { last24Hours: 302, previous24Hours: 291, changePercent: 3.8 },
  canceledTasks: { canceled: 83, confirmed: 1_466, percent: 5.4 },
  openWarehouseOrders: { total: 6, open: 5, inProcess: 1, unknown: 0 },
  binUtilization: { totalBins: 2_868, occupiedBins: 1_710, percent: 59.6 },
  openDeliveries: { inbound: { open: 28, overdue: 1 }, outbound: { open: 60, overdue: 0 } },
};
const FILTERS: Filters = { warehouseCode: 'WH01', range: { preset: 'last7Days' } };
const answer = (query: QueryStub<Overview>) => {
  vi.mocked(useOverview).mockReturnValue(query as ReturnType<typeof useOverview>);
};

describeCardStates({
  title: 'Open tasks',
  card: <OverviewTiles {...FILTERS} />,
  answer,
  data: DATA,
});

describe('the tiles', () => {
  it.each([
    ['Open tasks', '15', 'Right now', '/warehouse-tasks'],
    ['Tasks confirmed today', '9', 'Since midnight Europe/Berlin', '/warehouse-tasks'],
    ['Confirmed in 24 hours', '302', '+3.8%', '/warehouse-tasks'],
    ['Canceled tasks', '5.4%', '83 of 1,549 · Last 7 days', '/warehouse-tasks'],
    ['Open warehouse orders', '6', '1 in process', '/warehouse-tasks'],
    ['Bins in use', '59.6%', '1,710 of 2,868 bins', '/stock'],
    ['Open inbound deliveries', '28', '1 overdue', '/deliveries'],
    ['Open outbound deliveries', '60', 'None is overdue', '/deliveries'],
  ])('show "%s" and lead to more about it, with the same filters', (label, value, note, path) => {
    answer(loaded(DATA));
    renderAt(<OverviewTiles {...FILTERS} />, '/?warehouse=WH01');

    expect(useOverview).toHaveBeenCalledWith(FILTERS);
    expect(cardNamed(label).getByText(value)).toBeInTheDocument();
    expect(cardNamed(label).getByText(note)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: label })).toHaveAttribute(
      'href',
      `${path}?warehouse=WH01`,
    );
  });

  it('say so when there is nothing to divide by or to compare with', () => {
    answer(
      loaded({
        ...DATA,
        throughput: { last24Hours: 3, previous24Hours: 0, changePercent: null },
        canceledTasks: { canceled: 0, confirmed: 0, percent: null },
      }),
    );
    renderAt(<OverviewTiles {...FILTERS} />);

    expect(cardNamed('Canceled tasks').getByText('–')).toBeInTheDocument();
    expect(
      cardNamed('Confirmed in 24 hours').getByText('Nothing to compare with'),
    ).toBeInTheDocument();
  });

  it('do not hide warehouse orders with an unknown status', () => {
    answer(
      loaded({ ...DATA, openWarehouseOrders: { total: 8, open: 5, inProcess: 1, unknown: 2 } }),
    );
    renderAt(<OverviewTiles {...FILTERS} />);

    expect(
      cardNamed('Open warehouse orders').getByText('1 in process, 2 with an unknown status'),
    ).toBeInTheDocument();
  });
});
