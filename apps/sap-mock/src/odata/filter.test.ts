import { describe, expect, it } from 'vitest';

import type { FieldType, Row } from './entity.ts';
import { parseFilter } from './filter.ts';

const FIELDS: Record<string, FieldType> = {
  Name: 'string',
  Size: 'number',
  IsOpen: 'boolean',
  At: 'dateTime',
};
const row = (values: Row): Row => ({
  Name: 'a',
  Size: 1,
  IsOpen: true,
  At: '2026-03-18T11:00:00Z',
  ...values,
});

describe('parseFilter', () => {
  it.each([
    ["Name eq 'a'", true],
    ["Name ne 'a'", false],
    ["Name eq ''", false],
    ['Size gt 1', false],
    ['Size ge 1', true],
    ['Size lt 1.5', true],
    ['Size le 0', false],
    ['IsOpen eq true', true],
    ['At ge 2026-03-18T11:00:00Z', true],
    ['At ge 2026-03-18T12:00:00+01:00', true],
    ['At gt 2026-03-18T11:00:00.000Z', false],
    // "and" binds more tightly than "or".
    ["Name eq 'a' or Size eq 2 and Size eq 3", true],
    ["(Name eq 'a' or Size eq 2) and Size eq 3", false],
  ])('%s is %s', (filter, expected) => {
    expect(parseFilter(filter, FIELDS)(row({}))).toBe(expected);
  });

  it('reads two quotes as one, and words inside quotes as text', () => {
    expect(parseFilter("Name eq 'it''s or (not)'", FIELDS)(row({ Name: "it's or (not)" }))).toBe(
      true,
    );
  });

  it('treats null as neither greater nor smaller than anything', () => {
    const unset = row({ At: null });

    expect(parseFilter('At ge 2026-03-18T11:00:00Z', FIELDS)(unset)).toBe(false);
    expect(parseFilter('At lt 2026-03-18T11:00:00Z', FIELDS)(unset)).toBe(false);
    expect(parseFilter('At eq null', FIELDS)(unset)).toBe(true);
    expect(parseFilter('At ne null', FIELDS)(unset)).toBe(false);
  });

  it.each([
    ['Weight eq 1', "Weight, which the mock doesn't have"],
    ["contains(Name,'a')", "contains, which the mock doesn't have"],
    ["Name like 'a'", "like, which the mock doesn't support"],
    ['Name eq a', 'not a string'],
    ["Size eq '1'", 'not a number'],
    ['At ge 2026-03-18', 'not a dateTime'],
    ["(Name eq 'a'", 'without a closing one'],
    ["Name eq 'a' Size eq 1", 'not understood from "Size"'],
    ["Name eq 'a", 'not understood'],
    ['Name eq', 'ends where a value is expected'],
  ])('rejects %s', (filter, problem) => {
    expect(() => parseFilter(filter, FIELDS)).toThrow(problem);
  });
});
