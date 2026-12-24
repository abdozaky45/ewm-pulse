import { hashContent } from '../domain/content-hash';
import { planWrites, type StoredVersion } from '../domain/write-plan';

interface Bin {
  readonly code: string;
  readonly isEmpty: boolean;
}
const EMPTY: Bin = { code: 'A', isEmpty: true };
const FULL: Bin = { code: 'A', isEmpty: false };

const keyOf = ({ code }: Bin) => code;
const stored = (record: Bin, isDeleted = false): StoredVersion => ({
  id: `id-${record.code}`,
  key: record.code,
  contentHash: hashContent(record),
  isDeleted,
});

describe('planWrites', () => {
  it('creates what is not stored yet', () => {
    expect(planWrites([EMPTY], keyOf, [])).toEqual({
      created: [{ record: EMPTY, contentHash: hashContent(EMPTY) }],
      updated: [],
      unchangedIds: [],
    });
  });

  it('skips what is stored already', () => {
    expect(planWrites([EMPTY], keyOf, [stored(EMPTY)])).toEqual({
      created: [],
      updated: [],
      unchangedIds: ['id-A'],
    });
  });

  it('updates what has changed', () => {
    expect(planWrites([FULL], keyOf, [stored(EMPTY)])).toEqual({
      created: [],
      updated: [{ id: 'id-A', record: FULL, contentHash: hashContent(FULL) }],
      unchangedIds: [],
    });
  });

  it('brings back a deleted record, although its content is the same', () => {
    const { updated, unchangedIds } = planWrites([EMPTY], keyOf, [stored(EMPTY, true)]);

    expect(updated.map(({ id }) => id)).toEqual(['id-A']);
    expect(unchangedIds).toEqual([]);
  });

  it('writes a record once that SAP sent twice, as it was the last time', () => {
    const { created } = planWrites([EMPTY, FULL], keyOf, []);

    expect(created.map(({ record }) => record)).toEqual([FULL]);
  });
});

describe('hashContent', () => {
  it('ignores the order of the fields, also in nested objects', () => {
    expect(hashContent({ a: 1, b: { c: 2, d: null } })).toBe(
      hashContent({ b: { d: null, c: 2 }, a: 1 }),
    );
  });

  it.each([
    ['a value', { a: 1 }, { a: 2 }],
    ['a missing value', { a: null }, { a: '' }],
    ['a time', { a: new Date(0) }, { a: new Date(1000) }],
    ['a nested value', { a: { b: 1 } }, { a: { b: 2 } }],
    ['an item of a list', { a: [{ b: 1 }] }, { a: [{ b: 2 }] }],
    ['the order of a list', { a: [1, 2] }, { a: [2, 1] }],
    ['a field moving into another one', { a: '1', b: '' }, { a: '', b: '1' }],
  ])('sees a difference in %s', (_, a, b) => {
    expect(hashContent(a)).not.toBe(hashContent(b));
  });
});
