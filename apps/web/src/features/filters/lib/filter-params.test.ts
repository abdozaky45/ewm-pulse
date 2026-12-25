import { describe, expect, it } from 'vitest';

import {
  type DateRange,
  describeRange,
  findProblem,
  labelOf,
  lengthOf,
  readFilters,
  searchOf,
  toRangeQuery,
  writeFilters,
} from './filter-params';

const read = (search: string) => readFilters(new URLSearchParams(search));
/** Intl puts thin spaces around the dash. */
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('reading an address', () => {
  it('finds all warehouses and the last 7 days when it says nothing', () => {
    expect(read('')).toEqual({ warehouseCode: undefined, range: { preset: 'last7Days' } });
  });

  it('finds the warehouse and the preset', () => {
    expect(read('warehouse=WH01&range=today')).toEqual({
      warehouseCode: 'WH01',
      range: { preset: 'today' },
    });
  });

  it('finds two days', () => {
    expect(read('from=2026-03-01&to=2026-03-08').range).toEqual({
      from: '2026-03-01',
      to: '2026-03-08',
    });
  });

  it.each([
    ['an unknown preset', 'range=lastCentury'],
    ['a preset that only the API has', 'range=last24Hours'],
    ['only one day', 'from=2026-03-01'],
    ['a day that does not exist', 'from=2026-02-30&to=2026-03-08'],
    ['days in the wrong order', 'from=2026-03-08&to=2026-03-01'],
    ['more than a year', 'from=2025-01-01&to=2026-01-02'],
    ['a code that no warehouse can have', 'warehouse=WH0001'],
    ['an empty code', 'warehouse='],
  ])('ignores %s', (_, search) => {
    expect(read(search)).toEqual(read(''));
  });
});

describe('writing an address', () => {
  const write = (search: string, change: Parameters<typeof writeFilters>[1]) =>
    writeFilters(new URLSearchParams(search), change).toString();

  it('changes one filter and keeps everything else', () => {
    expect(write('bucket=hour&range=today', { warehouseCode: 'WH01' })).toBe(
      'bucket=hour&warehouse=WH01&range=today',
    );
    expect(write('warehouse=WH01&bucket=hour', { range: { preset: 'last30Days' } })).toBe(
      'bucket=hour&warehouse=WH01&range=last30Days',
    );
  });

  it('has either a preset or two days', () => {
    const days = { from: '2026-03-01', to: '2026-03-08' };

    expect(write('range=today', { range: days })).toBe('from=2026-03-01&to=2026-03-08');
    expect(write('from=2026-03-01&to=2026-03-08', { range: { preset: 'today' } })).toBe(
      'range=today',
    );
  });

  it('stays short when a filter is what it is anyway', () => {
    expect(write('warehouse=WH01', { warehouseCode: undefined })).toBe('');
    expect(write('range=today', { range: { preset: 'last7Days' } })).toBe('');
  });
});

it('takes only the filters along to another page', () => {
  const search = (text: string) => searchOf(new URLSearchParams(text));

  expect(search('warehouse=WH01&bucket=hour&range=today')).toBe('?warehouse=WH01&range=today');
  expect(search('bucket=hour&range=nonsense')).toBe('');
});

it('says what is wrong with two days', () => {
  expect(findProblem({ from: '', to: '2026-03-01' })).toBe('Choose a first and a last day.');
  expect(findProblem({ from: '2026-03-02', to: '2026-03-01' })).toBe(
    'The first day must not be after the last one.',
  );
  expect(findProblem({ from: '2025-03-01', to: '2026-03-01' })).toBeUndefined();
  expect(findProblem({ from: '2025-02-28', to: '2026-03-01' })).toBe('Choose at most 366 days.');
});

it.each<[DateRange, { label: string; sentence: string; length: number; query: object }]>([
  [
    { preset: 'today' },
    { label: 'Today', sentence: 'today', length: 1, query: { preset: 'today' } },
  ],
  [
    { preset: 'last30Days' },
    {
      label: 'Last 30 days',
      sentence: 'in the last 30 days',
      length: 30,
      query: { preset: 'last30Days' },
    },
  ],
  [
    { from: '2026-02-27', to: '2026-02-28' },
    {
      label: 'Feb 27 – 28, 2026',
      sentence: 'between Feb 27, 2026 and Feb 28, 2026',
      length: 2,
      // The API leaves the last day out.
      query: { from: '2026-02-27', to: '2026-03-01' },
    },
  ],
  [
    { from: '2026-02-28', to: '2026-02-28' },
    {
      label: 'Feb 28, 2026',
      sentence: 'on Feb 28, 2026',
      length: 1,
      query: { from: '2026-02-28', to: '2026-03-01' },
    },
  ],
])('puts %j in words, in days and in a query', (range, { label, sentence, length, query }) => {
  expect(plain(labelOf(range))).toBe(label);
  expect(plain(describeRange(range))).toBe(sentence);
  expect(lengthOf(range)).toBe(length);
  expect(toRangeQuery(range)).toEqual(query);
});
