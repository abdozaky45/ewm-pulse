import type { Schemas } from '@ewm-pulse/contracts';
import { expect, it, vi } from 'vitest';

import { cardNamed, describeCardStates, readTable, renderAt } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useDeliveries } from '../api/use-deliveries';
import { DeliveriesByDueDateCard } from './deliveries-by-due-date-card';
import { DeliveriesByStatusCard } from './deliveries-by-status-card';
import { OpenDeliveriesTiles } from './open-deliveries-tiles';
import { OverdueDeliveriesCard } from './overdue-deliveries-card';

vi.mock('../api/use-deliveries');

type Deliveries = Schemas['DeliveriesDto'];

const INBOUND: Schemas['OpenDeliveriesDto'] = {
  open: 28,
  byStatus: { notStarted: 20, partial: 8, unknown: 0 },
  overdue: 5,
  notDue: 23,
  withoutDate: 0,
  overdueByDays: [
    { fromDays: 0, toDays: 1, count: 4 },
    { fromDays: 1, toDays: 3, count: 0 },
    { fromDays: 7, toDays: null, count: 1 },
  ],
};
const OUTBOUND: Schemas['OpenDeliveriesDto'] = {
  open: 60,
  byStatus: { notStarted: 60, partial: 0, unknown: 0 },
  overdue: 0,
  notDue: 60,
  withoutDate: 0,
  overdueByDays: INBOUND.overdueByDays.map((group) => ({ ...group, count: 0 })),
};
const NOTHING: Schemas['OpenDeliveriesDto'] = {
  ...OUTBOUND,
  open: 0,
  byStatus: { notStarted: 0, partial: 0, unknown: 0 },
  notDue: 0,
};
const DATA: Deliveries = { ...FRESH, inbound: INBOUND, outbound: OUTBOUND };
const NO_DELIVERIES: Deliveries = { ...FRESH, inbound: NOTHING, outbound: NOTHING };
const answer = (query: QueryStub<Deliveries>) => {
  vi.mocked(useDeliveries).mockReturnValue(query as ReturnType<typeof useDeliveries>);
};

describeCardStates({
  title: 'Open inbound deliveries',
  card: <OpenDeliveriesTiles warehouseCode={undefined} />,
  answer,
  data: DATA,
});
describeCardStates({
  title: 'Open deliveries by status',
  card: <DeliveriesByStatusCard warehouseCode={undefined} />,
  answer,
  data: DATA,
  empty: { data: NO_DELIVERIES, message: 'No open deliveries right now.' },
});
describeCardStates({
  title: 'Open deliveries by due date',
  card: <DeliveriesByDueDateCard warehouseCode={undefined} />,
  answer,
  data: DATA,
  empty: { data: NO_DELIVERIES, message: 'No open deliveries right now.' },
});
describeCardStates({
  title: 'Overdue deliveries by age',
  card: <OverdueDeliveriesCard warehouseCode={undefined} />,
  answer,
  data: DATA,
  empty: { data: { ...DATA, inbound: OUTBOUND }, message: 'Nothing is overdue right now.' },
});

it('counts what is open and what is late, and warns only about the latter', () => {
  answer(loaded(DATA));
  renderAt(<OpenDeliveriesTiles warehouseCode="WH01" />);

  expect(useDeliveries).toHaveBeenCalledWith({ warehouseCode: 'WH01' });
  expect(cardNamed('Open inbound deliveries').getByText('28')).toBeInTheDocument();
  expect(cardNamed('Overdue inbound deliveries').getByText('5')).toBeInTheDocument();
  expect(
    cardNamed('Overdue inbound deliveries').getByText('Should have arrived already'),
  ).toBeInTheDocument();
  expect(cardNamed('Open outbound deliveries').getByText('60')).toBeInTheDocument();
  expect(cardNamed('Overdue outbound deliveries').getByText('Nothing is late')).toBeInTheDocument();
});

it('counts both directions by status, by due date and by how late they are', async () => {
  answer(loaded(DATA));
  renderAt(
    <>
      <DeliveriesByStatusCard warehouseCode={undefined} />
      <DeliveriesByDueDateCard warehouseCode={undefined} />
      <OverdueDeliveriesCard warehouseCode={undefined} />
    </>,
  );

  expect(await readTable('Open deliveries by status')).toEqual([
    ['Status', 'Inbound', 'Outbound'],
    ['Not started', '20', '60'],
    ['Partly done', '8', '0'],
  ]);
  expect(await readTable('Open deliveries by due date')).toEqual([
    ['Due', 'Inbound', 'Outbound'],
    ['Overdue', '5', '0'],
    ['Not due yet', '23', '60'],
  ]);
  expect(await readTable('Overdue deliveries by age')).toEqual([
    ['Overdue for', 'Inbound', 'Outbound'],
    ['Under 1 day', '4', '0'],
    ['1–3 days', '0', '0'],
    ['7 days or more', '1', '0'],
  ]);
});

it('does not hide deliveries with an unknown status or without a date', async () => {
  answer(
    loaded({
      ...DATA,
      outbound: {
        ...OUTBOUND,
        byStatus: { ...OUTBOUND.byStatus, unknown: 2 },
        withoutDate: 3,
      },
    }),
  );
  renderAt(
    <>
      <DeliveriesByStatusCard warehouseCode={undefined} />
      <DeliveriesByDueDateCard warehouseCode={undefined} />
    </>,
  );

  expect((await readTable('Open deliveries by status')).at(-1)).toEqual([
    'Unknown status',
    '0',
    '2',
  ]);
  expect((await readTable('Open deliveries by due date')).at(-1)).toEqual(['No date', '0', '3']);
});
