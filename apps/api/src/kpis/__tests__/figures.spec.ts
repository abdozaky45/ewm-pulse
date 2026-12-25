import { ageGroupsOf, TASK_AGE_LIMITS } from '../domain/age-groups';
import { utilizationOf } from '../domain/bin-utilization';
import { type DeliveryCount, openDeliveriesOf } from '../domain/open-deliveries';
import { changePercent, percentOf } from '../domain/percentages';
import { sumOfQuantities } from '../domain/quantities';
import { totalsOf } from '../domain/tasks-by-type';

describe('percentages', () => {
  it.each([
    [150, 100, 50],
    [50, 100, -50],
    [0, 100, -100],
    [100, 100, 0],
    [4, 3, 33.3],
    [2, 3, -33.3],
  ])('from %2$i to %1$i is a change of %3$d %%', (current, previous, expected) => {
    expect(changePercent(current, previous)).toBe(expected);
  });

  it('do not exist when there was nothing before', () => {
    expect(changePercent(5, 0)).toBeNull();
    expect(changePercent(0, 0)).toBeNull();
    expect(percentOf(0, 0)).toBeNull();
  });

  it('have one decimal', () => {
    expect(percentOf(1, 3)).toBe(33.3);
    expect(percentOf(2, 3)).toBe(66.7);
    expect(percentOf(3, 3)).toBe(100);
  });
});

it('makes a group before the first limit and one after the last', () => {
  expect(ageGroupsOf(TASK_AGE_LIMITS)).toEqual([
    { from: 0, to: 1 },
    { from: 1, to: 4 },
    { from: 4, to: 24 },
    { from: 24, to: null },
  ]);
});

it('adds up tasks, and has a number for every type', () => {
  expect(
    totalsOf([
      { type: 'picking', count: 2 },
      { type: 'picking', count: 3 },
      { type: 'unknown', count: 1 },
    ]),
  ).toEqual({
    total: 6,
    byType: {
      putaway: 0,
      picking: 5,
      internalMovement: 0,
      physicalInventory: 0,
      postingChange: 0,
      unknown: 1,
    },
  });
});

it('adds up quantities without the noise of binary fractions', () => {
  const sum = (...quantities: number[]) =>
    sumOfQuantities(quantities.map((quantity) => ({ quantity })));

  expect(sum(0.1, 0.2)).toBe(0.3);
  expect(sum(123_456_789.125, 0.001)).toBe(123_456_789.126);
  expect(sum()).toBe(0);
});

it('weighs storage types by their number of bins', () => {
  expect(
    utilizationOf([
      { occupiedBins: 9, totalBins: 10 },
      { occupiedBins: 0, totalBins: 90 },
    ]),
  ).toEqual({ occupiedBins: 9, totalBins: 100, percent: 9 });
  expect(utilizationOf([])).toEqual({ occupiedBins: 0, totalBins: 0, percent: null });
});

it('splits open deliveries by status and by date, so that both add up to all of them', () => {
  const count = (rest: Partial<DeliveryCount>): DeliveryCount => ({
    direction: 'inbound',
    status: 'notStarted',
    planned: 'notDue',
    count: 1,
    ...rest,
  });

  expect(
    openDeliveriesOf('inbound', [
      count({ count: 5 }),
      count({ status: 'partial', planned: 0, count: 2 }),
      count({ planned: 3 }),
      count({ status: 'unknown', planned: 'withoutDate' }),
      count({ direction: 'outbound', planned: 1, count: 100 }),
    ]),
  ).toEqual({
    open: 9,
    byStatus: { notStarted: 6, partial: 2, unknown: 1 },
    withoutDate: 1,
    notDue: 5,
    overdue: 3,
    overdueByDays: [
      { fromDays: 0, toDays: 1, count: 2 },
      { fromDays: 1, toDays: 3, count: 0 },
      { fromDays: 3, toDays: 7, count: 0 },
      { fromDays: 7, toDays: null, count: 1 },
    ],
  });
});
