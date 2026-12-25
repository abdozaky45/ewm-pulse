import type { Schemas } from '@ewm-pulse/contracts';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DateRange } from '@/features/filters';
import { cardNamed, describeCardStates, readTable, renderAt } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useThroughput } from '../api/use-throughput';
import { FilteredThroughputCard } from './filtered-throughput-card';
import { ThroughputCard } from './throughput-card';

vi.mock('../api/use-throughput');

type Throughput = Schemas['ThroughputDto'];

const NO_TASKS = {
  putaway: 0,
  picking: 0,
  internalMovement: 0,
  physicalInventory: 0,
  postingChange: 0,
  unknown: 0,
};
const DATA: Throughput = {
  ...FRESH,
  range: { from: '2026-03-16T23:00:00.000Z', to: '2026-03-18T12:00:00.000Z', timeZone: 'UTC' },
  bucket: 'day',
  total: 1_250,
  byType: { ...NO_TASKS, picking: 1_240, unknown: 10 },
  buckets: [
    {
      // Midnight in Berlin.
      startsAt: '2026-03-16T23:00:00.000Z',
      endsAt: '2026-03-17T23:00:00.000Z',
      total: 1_250,
      byType: { ...NO_TASKS, picking: 1_240, unknown: 10 },
      isFinal: true,
    },
    {
      startsAt: '2026-03-17T23:00:00.000Z',
      endsAt: '2026-03-18T12:00:00.000Z',
      total: 0,
      byType: NO_TASKS,
      isFinal: false,
    },
  ],
};
const WEEK: DateRange = { preset: 'last7Days' };

const answer = (query: QueryStub<Throughput>) => {
  vi.mocked(useThroughput).mockReturnValue(query as ReturnType<typeof useThroughput>);
};

describeCardStates({
  title: 'Throughput',
  card: <ThroughputCard warehouseCode={undefined} range={WEEK} bucket="day" />,
  answer,
  data: DATA,
  empty: {
    data: { ...DATA, total: 0, byType: NO_TASKS },
    message: 'No task was confirmed in the last 7 days.',
  },
});

it('counts tasks per day, only for types that have some', async () => {
  answer(loaded(DATA));
  renderAt(<ThroughputCard warehouseCode="WH01" range={WEEK} bucket="day" />);

  expect(useThroughput).toHaveBeenCalledWith({ warehouseCode: 'WH01', range: WEEK, bucket: 'day' });
  expect(await readTable('Throughput')).toEqual([
    ['Day (Europe/Berlin)', 'Picking', 'Unknown type', 'Total'],
    ['Tue, Mar 17', '1,240', '10', '1,250'],
    ['Wed, Mar 18 · Today so far', '0', '0', '0'],
  ]);
});

it('explains the lighter bar of the day or the hour that goes on, when there is one', () => {
  const legend = () => screen.getAllByRole('listitem').map(({ textContent }) => textContent);
  answer(loaded(DATA));

  renderAt(<ThroughputCard warehouseCode={undefined} range={WEEK} bucket="day" />);
  expect(legend()).toEqual(['Picking', 'Unknown type', 'Today so far']);
  cleanup();

  renderAt(<ThroughputCard warehouseCode={undefined} range={WEEK} bucket="hour" />);
  expect(legend()).toContain('This hour so far');
  cleanup();

  answer(loaded({ ...DATA, buckets: DATA.buckets.slice(0, 1) }));
  renderAt(<ThroughputCard warehouseCode={undefined} range={WEEK} bucket="day" />);
  expect(legend()).toEqual(['Picking', 'Unknown type']);
});

it('counts tasks per hour, on the clocks of the warehouses', async () => {
  answer(loaded(DATA));
  renderAt(<ThroughputCard warehouseCode={undefined} range={WEEK} bucket="hour" />);

  const [header, first] = await readTable('Throughput');
  expect(header?.[0]).toBe('Hour (Europe/Berlin)');
  expect(first?.[0]).toBe('Mar 17, 00:00');
});

describe('per hour or per day', () => {
  const lastBucket = () => vi.mocked(useThroughput).mock.lastCall?.[0].bucket;
  const show = (range: DateRange, address = '/') => {
    renderAt(
      <>
        <FilteredThroughputCard warehouseCode={undefined} range={range} />
        <Address />
      </>,
      address,
    );
  };

  beforeEach(() => {
    answer(loaded(DATA));
  });

  it.each<[string, DateRange, string, string]>([
    ['hours for one day', { preset: 'today' }, '/', 'hour'],
    ['days for a week', WEEK, '/', 'day'],
    ['what the address says', WEEK, '/?bucket=hour', 'hour'],
    ['what the address says for one day, too', { preset: 'today' }, '/?bucket=day', 'day'],
    [
      'days for a month, whatever the address says',
      { preset: 'last30Days' },
      '/?bucket=hour',
      'day',
    ],
    ['the usual one for nonsense', WEEK, '/?bucket=week', 'day'],
  ])('shows %s', (_, range, address, bucket) => {
    show(range, address);

    expect(lastBucket()).toBe(bucket);
  });

  it('is a choice, which the address keeps', async () => {
    show(WEEK, '/?warehouse=WH01');
    expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked();

    await userEvent.click(screen.getByRole('radio', { name: 'Hourly' }));

    expect(lastBucket()).toBe('hour');
    expect(screen.getByRole('status')).toHaveTextContent('?warehouse=WH01&bucket=hour');
  });

  it('is no choice when there would be too many hours, and says so', () => {
    show({ from: '2026-03-01', to: '2026-03-15' });

    expect(screen.getByRole('radio', { name: 'Hourly' })).toBeDisabled();
    expect(
      cardNamed('Throughput').getByText(/Hours are possible for up to 14 days\.$/),
    ).toBeInTheDocument();
  });

  it('is a choice for exactly 14 days', () => {
    show({ from: '2026-03-01', to: '2026-03-14' });

    expect(screen.getByRole('radio', { name: 'Hourly' })).toBeEnabled();
  });
});

function Address() {
  return <output>{useLocation().search}</output>;
}
