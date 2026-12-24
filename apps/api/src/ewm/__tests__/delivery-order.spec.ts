import { combineProgress, type ProgressStatus } from '../domain/delivery-order';

describe('combineProgress', () => {
  it.each<[ProgressStatus[], ProgressStatus]>([
    [['notStarted', 'notStarted'], 'notStarted'],
    [['completed', 'completed'], 'completed'],
    [['completed', 'notStarted'], 'partial'],
    [['partial'], 'partial'],
    [['completed', 'notRelevant'], 'completed'],
    [['notRelevant'], 'notRelevant'],
    [[], 'notRelevant'],
    [['completed', 'unknown'], 'unknown'],
  ])('%j becomes %s', (items, delivery) => {
    expect(combineProgress(items)).toBe(delivery);
  });
});
