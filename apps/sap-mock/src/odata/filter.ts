import type { FieldType, Row, Value } from './entity.ts';
import { badRequest } from './odata-error.ts';

type Fields = Readonly<Record<string, FieldType>>;
type Predicate = (row: Row) => boolean;

const COMPARISONS: Readonly<Record<string, (order: number) => boolean>> = {
  eq: (order) => order === 0,
  ne: (order) => order !== 0,
  gt: (order) => order > 0,
  ge: (order) => order >= 0,
  lt: (order) => order < 0,
  le: (order) => order <= 0,
};

/** A quoted string, in which `''` is one quote, or a parenthesis, or anything without spaces. */
const TOKEN = /\s*('(?:[^']|'')*'|[()]|[^\s()']+)/y;

/**
 * Turns `$filter` into a function. Supports the comparisons above, `and`, `or` and parentheses.
 * Anything else is an error, so that the mock never answers with more or fewer records than SAP would.
 */
export function parseFilter(filter: string, fields: Fields): Predicate {
  const tokens = tokenize(filter);
  let position = 0;

  const accept = (token: string): boolean => {
    const found = tokens[position] === token;
    position += found ? 1 : 0;
    return found;
  };
  const take = (what: string): string => {
    const token = tokens[position];
    if (token === undefined) {
      throw badRequest(`$filter ends where ${what} is expected`);
    }
    position += 1;
    return token;
  };

  const parseOr = (): Predicate => {
    const parts = [parseAnd()];
    while (accept('or')) {
      parts.push(parseAnd());
    }
    return (row) => parts.some((matches) => matches(row));
  };
  const parseAnd = (): Predicate => {
    const parts = [parseTerm()];
    while (accept('and')) {
      parts.push(parseTerm());
    }
    return (row) => parts.every((matches) => matches(row));
  };
  const parseTerm = (): Predicate => {
    if (!accept('(')) {
      return parseComparison();
    }
    const inner = parseOr();
    if (!accept(')')) {
      throw badRequest('$filter has an opening parenthesis without a closing one');
    }
    return inner;
  };
  const parseComparison = (): Predicate => {
    const field = take('a field');
    const type = fields[field];
    if (!type) {
      throw badRequest(`$filter uses ${field}, which the mock doesn't have`);
    }
    const operator = take('an operator');
    const matches = COMPARISONS[operator];
    if (!matches) {
      throw badRequest(`$filter uses ${operator}, which the mock doesn't support`);
    }
    const expected = parseLiteral(take('a value'), type, field);
    return (row) => {
      const order = compare(row[field] ?? null, expected, type);
      // Nothing is greater or smaller than null, and only null equals null.
      return order === undefined ? operator === 'ne' : matches(order);
    };
  };

  const predicate = parseOr();
  if (position < tokens.length) {
    throw badRequest(`$filter is not understood from "${tokens[position] ?? ''}" on`);
  }
  return predicate;
}

function tokenize(filter: string): string[] {
  const text = filter.trimEnd();
  const tokens: string[] = [];
  TOKEN.lastIndex = 0;

  while (TOKEN.lastIndex < text.length) {
    const start = TOKEN.lastIndex;
    const token = TOKEN.exec(text)?.[1];
    if (token === undefined) {
      throw badRequest(`$filter is not understood from "${text.slice(start)}" on`);
    }
    tokens.push(token);
  }
  return tokens;
}

function parseLiteral(token: string, type: FieldType, field: string): Value {
  if (token === 'null') {
    return null;
  }
  const isValid = {
    string: () => token.startsWith("'"),
    number: () => /^-?\d+(\.\d+)?$/.test(token),
    boolean: () => token === 'true' || token === 'false',
    date: () => /^\d{4}-\d{2}-\d{2}$/.test(token),
    dateTime: () => /^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(token),
    guid: () => /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(token),
  };
  if (!isValid[type]()) {
    throw badRequest(`$filter compares ${field} with ${token}, which is not a ${type}`);
  }
  switch (type) {
    case 'string':
      return token.slice(1, -1).replaceAll("''", "'");
    case 'number':
      return Number(token);
    case 'boolean':
      return token === 'true';
    case 'date':
    case 'dateTime':
    case 'guid':
      return token;
  }
}

/** Negative when `a` comes first. `undefined` when only one of them is null. */
export function compare(a: Value, b: Value, type: FieldType): number | undefined {
  if (a === null || b === null) {
    return a === b ? 0 : undefined;
  }
  if (type === 'dateTime') {
    return Date.parse(String(a)) - Date.parse(String(b));
  }
  return a === b ? 0 : a < b ? -1 : 1;
}
