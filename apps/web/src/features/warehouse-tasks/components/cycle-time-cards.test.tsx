import type { Schemas } from '@ewm-pulse/contracts';
import { expect, it, vi } from 'vitest';

import type { Filters } from '@/features/filters';
import { describeCardStates, readTable, renderAt, rowsOf } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useCycleTime } from '../api/use-cycle-time';
import { CycleTimeChartCard } from './cycle-time-chart-card';
import { CycleTimeTableCard } from './cycle-time-table-card';

vi.mock('../api/use-cycle-time');

type CycleTime = Schemas['CycleTimeDto'];

const DATA: CycleTime = {
  ...FRESH,
  range: { from: '2026-03-16T23:00:00.000Z', to: '2026-03-18T12:00:00.000Z', timeZone: 'UTC' },
  byType: [
    { type: 'putaway', count: 1_290, medianSeconds: 7_039, p90Seconds: 90_000 },
    { type: 'picking', count: 4, medianSeconds: 45, p90Seconds: 750 },
  ],
  days: [
    {
      startsAt: '2026-03-16T23:00:00.000Z',
      endsAt: '2026-03-17T23:00:00.000Z',
      byType: [
        { type: 'putaway', count: 1_290, medianSeconds: 7_039, p90Seconds: 90_000 },
        { type: 'picking', count: 4, medianSeconds: 45, p90Seconds: 750 },
      ],
    },
    { startsAt: '2026-03-17T23:00:00.000Z', endsAt: '2026-03-18T12:00:00.000Z', byType: [] },
  ],
};
const FILTERS: Filters = { warehouseCode: undefined, range: { preset: 'today' } };
const answer = (query: QueryStub<CycleTime>) => {
  vi.mocked(useCycleTime).mockReturnValue(query as ReturnType<typeof useCycleTime>);
};

describeCardStates({
  title: 'Median cycle time',
  card: <CycleTimeChartCard {...FILTERS} figure="medianSeconds" />,
  answer,
  data: DATA,
  empty: { data: { ...DATA, byType: [] }, message: 'No task was confirmed today.' },
});
describeCardStates({
  title: '90th percentile of the cycle time',
  card: <CycleTimeChartCard {...FILTERS} figure="p90Seconds" />,
  answer,
  data: DATA,
  empty: { data: { ...DATA, byType: [] }, message: 'No task was confirmed today.' },
});
describeCardStates({
  title: 'Cycle time by type',
  card: <CycleTimeTableCard {...FILTERS} />,
  answer,
  data: DATA,
  empty: { data: { ...DATA, byType: [] }, message: 'No task was confirmed today.' },
});

it('shows the median and the 90th percentile per day, with a gap for a day without tasks', async () => {
  answer(loaded(DATA));
  renderAt(
    <>
      <CycleTimeChartCard {...FILTERS} figure="medianSeconds" />
      <CycleTimeChartCard {...FILTERS} figure="p90Seconds" />
    </>,
  );

  expect(await readTable('Median cycle time')).toEqual([
    ['Day (Europe/Berlin)', 'Putaway', 'Picking'],
    ['Tue, Mar 17', '1 h 57 min', '45 s'],
    ['Wed, Mar 18', '–', '–'],
  ]);
  expect((await readTable('90th percentile of the cycle time'))[1]).toEqual([
    'Tue, Mar 17',
    '1 d 1 h',
    '12 min 30 s',
  ]);
});

it('shows both for the whole time, with the number of tasks behind them', () => {
  answer(loaded(DATA));
  renderAt(<CycleTimeTableCard {...FILTERS} />);

  expect(rowsOf('Cycle time by type')).toEqual([
    ['Type', 'Tasks', 'Median', '90th percentile'],
    ['Putaway', '1,290', '1 h 57 min', '1 d 1 h'],
    ['Picking', '4', '45 s', '12 min 30 s'],
  ]);
});
