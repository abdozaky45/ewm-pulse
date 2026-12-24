import type { EntitySet, Relation } from './entity.ts';
import { parseFilter } from './filter.ts';
import { badRequest } from './odata-error.ts';

export interface Expansion {
  readonly name: string;
  readonly relation: Relation;
  readonly select: readonly string[] | undefined;
}

export interface QueryOptions {
  readonly filter: ReturnType<typeof parseFilter> | undefined;
  readonly select: readonly string[] | undefined;
  readonly expand: readonly Expansion[];
  readonly orderBy: readonly { readonly field: string; readonly descending: boolean }[];
  readonly top: number | undefined;
  readonly skip: number;
  readonly count: boolean;
  /** Where the next page of a long answer starts. Only the mock itself creates these. */
  readonly skipToken: number;
}

const SUPPORTED = [
  '$count',
  '$expand',
  '$filter',
  '$orderby',
  '$select',
  '$skip',
  '$skiptoken',
  '$top',
];

/** Splits a query string. Unlike in a form, `+` is a plus sign and not a space. */
export function readQuery(search: string): Map<string, string> {
  const options = new Map<string, string>();

  for (const part of search.split('&').filter(Boolean)) {
    const [name = '', ...value] = part.split('=');
    const option = decode(name);
    // SAP has some parameters of its own, such as sap-client.
    if (option.startsWith('sap-')) {
      continue;
    }
    if (!SUPPORTED.includes(option)) {
      throw badRequest(`The mock doesn't support ${option}`);
    }
    if (options.has(option)) {
      throw badRequest(`${option} is there twice`);
    }
    options.set(option, decode(value.join('=')));
  }
  return options;
}

export function parseOptions(
  query: ReadonlyMap<string, string>,
  entitySet: EntitySet,
): QueryOptions {
  const filter = query.get('$filter');
  const select = query.get('$select');

  return {
    filter: filter === undefined ? undefined : parseFilter(filter, entitySet.fields),
    select: select === undefined ? undefined : parseSelect(select, entitySet),
    expand: parseExpand(query.get('$expand'), entitySet),
    orderBy: parseOrderBy(query.get('$orderby'), entitySet),
    top: parseCount('$top', query.get('$top')),
    skip: parseCount('$skip', query.get('$skip')) ?? 0,
    count: parseBoolean('$count', query.get('$count')),
    skipToken: parseCount('$skiptoken', query.get('$skiptoken')) ?? 0,
  };
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    throw badRequest('The query string is not encoded correctly');
  }
}

function parseSelect(text: string, entitySet: EntitySet): string[] {
  const names = text.split(',').map((name) => name.trim());
  for (const name of names) {
    requireField('$select', name, entitySet);
  }
  return names;
}

function parseOrderBy(text: string | undefined, entitySet: EntitySet): QueryOptions['orderBy'] {
  return (text?.split(',') ?? []).map((part) => {
    const [field = '', direction = 'asc', ...rest] = part.trim().split(/\s+/);
    requireField('$orderby', field, entitySet);
    if (!['asc', 'desc'].includes(direction) || rest.length > 0) {
      throw badRequest(`$orderby is not understood at "${part.trim()}"`);
    }
    return { field, descending: direction === 'desc' };
  });
}

/** Supports one or more names, each with an optional `$select` in parentheses. */
function parseExpand(text: string | undefined, entitySet: EntitySet): Expansion[] {
  // Commas also separate the selected fields, so split only at those outside parentheses.
  return (text?.split(/,(?![^(]*\))/) ?? []).map((part) => {
    const [, name = '', select] = /^\s*(\w+)(?:\(\$select=([\w,\s]+)\))?\s*$/.exec(part) ?? [];
    const relation = entitySet.expandable?.[name];
    if (!relation) {
      throw badRequest(`The mock can't expand "${part.trim()}" of ${entitySet.name}`);
    }
    return {
      name,
      relation,
      select: select === undefined ? undefined : parseSelect(select, relation.target),
    };
  });
}

function parseCount(option: string, text: string | undefined): number | undefined {
  if (text !== undefined && !/^\d+$/.test(text)) {
    throw badRequest(`${option} must be a whole number`);
  }
  return text === undefined ? undefined : Number(text);
}

function parseBoolean(option: string, text: string | undefined): boolean {
  if (text !== undefined && text !== 'true' && text !== 'false') {
    throw badRequest(`${option} must be true or false`);
  }
  return text === 'true';
}

function requireField(option: string, field: string, entitySet: EntitySet): void {
  if (!(field in entitySet.fields)) {
    throw badRequest(`${option} names ${field}, which the mock doesn't have in ${entitySet.name}`);
  }
}
