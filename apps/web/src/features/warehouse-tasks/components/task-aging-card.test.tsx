import type { Schemas } from '@ewm-pulse/contracts';
import { expect, it, vi } from 'vitest';

import { cardNamed, describeCardStates, readTable, renderAt } from '@/test/card-states';
import { FRESH, loaded, type QueryStub } from '@/test/queries';

import { useTaskAging } from '../api/use-task-aging';
import { TaskAgingCard } from './task-aging-card';

vi.mock('../api/use-task-aging');

type TaskAging = Schemas['TaskAgingDto'];

const NO_TASKS = {
  putaway: 0,
  picking: 0,
  internalMovement: 0,
  physicalInventory: 0,
  postingChange: 0,
  unknown: 0,
};
const DATA: TaskAging = {
  ...FRESH,
  total: 5,
  byType: { ...NO_TASKS, putaway: 2, picking: 3 },
  oldestCreatedAt: '2026-03-16T23:30:00.000Z',
  groups: [
    { fromHours: 0, toHours: 1, total: 4, byType: { ...NO_TASKS, putaway: 2, picking: 2 } },
    { fromHours: 1, toHours: 4, total: 0, byType: NO_TASKS },
    { fromHours: 24, toHours: null, total: 1, byType: { ...NO_TASKS, picking: 1 } },
  ],
};
const answer = (query: QueryStub<TaskAging>) => {
  vi.mocked(useTaskAging).mockReturnValue(query as ReturnType<typeof useTaskAging>);
};

describeCardStates({
  title: 'Open tasks by age',
  card: <TaskAgingCard warehouseCode={undefined} />,
  answer,
  data: DATA,
  empty: {
    data: { ...DATA, total: 0, byType: NO_TASKS, oldestCreatedAt: null },
    message: 'No open tasks right now: everything is done.',
  },
});

it('counts open tasks by age and type, and names the oldest', async () => {
  answer(loaded(DATA));
  renderAt(<TaskAgingCard warehouseCode="WH01" />);

  expect(useTaskAging).toHaveBeenCalledWith({ warehouseCode: 'WH01' });
  expect(
    cardNamed('Open tasks by age').getByText(/The oldest is from Mar 17, 00:30 Europe\/Berlin\.$/),
  ).toBeInTheDocument();
  expect(await readTable('Open tasks by age')).toEqual([
    ['Age', 'Putaway', 'Picking', 'Total'],
    ['Under 1 h', '2', '2', '4'],
    ['1–4 h', '0', '0', '0'],
    ['24 h or more', '0', '1', '1'],
  ]);
});
