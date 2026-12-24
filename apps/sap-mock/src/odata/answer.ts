import type { EntitySet, Row, Value } from './entity.ts';
import { compare } from './filter.ts';
import { type Expansion, parseOptions, type QueryOptions, readQuery } from './query-options.ts';

export interface CollectionBody {
  readonly '@odata.context': string;
  readonly '@odata.metadataEtag': string;
  readonly '@odata.count'?: number;
  readonly value: readonly unknown[];
  readonly '@odata.nextLink'?: string;
}

/**
 * Answers a request for a collection.
 *
 * @param search the query string, without the question mark.
 * @param maxPageSize longer answers are split, whatever `$top` says, and linked by `@odata.nextLink`.
 */
export function answerCollection(
  entitySet: EntitySet,
  search: string,
  { now, maxPageSize }: { readonly now: Date; readonly maxPageSize: number },
): CollectionBody {
  const query = readQuery(search);
  const options = parseOptions(query, entitySet);

  const matching = entitySet.rows(now).filter(options.filter ?? (() => true));
  const sorted = matching.toSorted(comparator(entitySet, options.orderBy));
  const { skip, top = sorted.length, skipToken } = options;
  const requested = sorted.slice(skip, skip + top);
  const end = skipToken + maxPageSize;

  return {
    '@odata.context': `$metadata#${entitySet.name}`,
    '@odata.metadataEtag': 'W/"20260101000000"',
    ...(options.count && { '@odata.count': matching.length }),
    value: present(requested.slice(skipToken, end), entitySet, options, now),
    ...(end < requested.length && { '@odata.nextLink': nextLink(entitySet, query, end) }),
  };
}

function comparator(
  { key, fields }: EntitySet,
  orderBy: QueryOptions['orderBy'],
): (a: Row, b: Row) => number {
  // By key at last, so that the order is the same for every page.
  const criteria = [...orderBy, ...key.map((field) => ({ field, descending: false }))];

  return (a, b) => {
    for (const { field, descending } of criteria) {
      const order = compareForSorting(a[field] ?? null, b[field] ?? null, fields[field]);
      if (order !== 0) {
        return descending ? -order : order;
      }
    }
    return 0;
  };
}

/** OData sorts null before every other value. */
function compareForSorting(a: Value, b: Value, type: EntitySet['fields'][string] = 'string') {
  return compare(a, b, type) ?? (a === null ? -1 : 1);
}

function present(
  rows: readonly Row[],
  entitySet: EntitySet,
  { select, expand }: { select: QueryOptions['select']; expand: readonly Expansion[] },
  now: Date,
): unknown[] {
  const related = expand.map(({ name, relation: { target, on }, select: selectRelated }) => {
    const groups = Map.groupBy(target.rows(now), (row) => join(row, on));
    return (row: Row) => [
      name,
      present(groups.get(join(row, on)) ?? [], target, { select: selectRelated, expand: [] }, now),
    ];
  });

  return rows.map((row) => ({
    ...(entitySet.isEditable && { '@odata.etag': `W/"SADL-${join(row, entitySet.key)}"` }),
    ...(select ? Object.fromEntries(select.map((field) => [field, row[field]])) : row),
    ...(entitySet.isEditable && !select && { SAP__Messages: [] }),
    ...Object.fromEntries(related.map((relatedTo) => relatedTo(row) as [string, unknown])),
  }));
}

function join(row: Row, fields: readonly string[]): string {
  return fields.map((field) => String(row[field])).join('~');
}

function nextLink(entitySet: EntitySet, query: ReadonlyMap<string, string>, start: number): string {
  const search = [...new Map(query).set('$skiptoken', String(start))]
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('&');
  return `${entitySet.name}?${search}`;
}
