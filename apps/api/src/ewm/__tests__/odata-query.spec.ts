import { and, eq, or, since, toQueryString } from '../adapters/odata/odata-query';

it('writes every option, encoded, in a fixed order', () => {
  const query = toQueryString({
    skip: 20,
    top: 10,
    orderBy: ['A', 'B'],
    select: ['A', 'B'],
    expand: { name: '_Items', select: ['C', 'D'] },
    filter: and(eq('A', 'x y'), eq('B', '')),
  });

  expect(query).toBe(
    "$filter=A%20eq%20'x%20y'%20and%20B%20eq%20''&$select=A%2CB" +
      '&$expand=_Items(%24select%3DC%2CD)&$orderby=A%2CB&$top=10&$skip=20',
  );
});

it('leaves out what is not set', () => {
  expect(toQueryString({})).toBe('');
  expect(and(eq('A', '1'), undefined)).toBe("A eq '1'");
});

it('keeps a value from ending its own quotes', () => {
  expect(eq('A', "x' or B eq 'y")).toBe("A eq 'x'' or B eq ''y'");
  expect(toQueryString({ filter: eq('A', '1&$top=1') })).toBe("$filter=A%20eq%20'1%26%24top%3D1'");
});

it('puts alternatives in parentheses', () => {
  expect(and(or(eq('A', '1'), eq('A', '2')), eq('B', '3'))).toBe(
    "(A eq '1' or A eq '2') and B eq '3'",
  );
});

it('cuts off milliseconds, because SAP has none', () => {
  expect(since('At', new Date('2026-03-18T11:00:00.999Z'))).toBe('At ge 2026-03-18T11:00:00Z');
});
