/** A condition for `$filter`. Create it with the functions below, which quote the values. */
export type Filter = string & { readonly isFilter: unique symbol };

export interface ODataQuery {
  readonly filter?: Filter | undefined;
  readonly select?: readonly string[];
  readonly expand?: { readonly name: string; readonly select: readonly string[] };
  readonly orderBy?: readonly string[];
  readonly top?: number;
  readonly skip?: number;
}

export function eq(field: string, value: string): Filter {
  return `${field} eq '${value.replaceAll("'", "''")}'` as Filter;
}

/** At that time or later. SAP stores whole seconds, so milliseconds would exclude the same second. */
export function since(field: string, time: Date): Filter {
  const wholeSeconds = `${time.toISOString().slice(0, 19)}Z`;
  return `${field} ge ${wholeSeconds}` as Filter;
}

/** Leaves out what is `undefined`, so that optional conditions need no special case. */
export function and(...filters: readonly (Filter | undefined)[]): Filter {
  return filters.filter((filter) => filter !== undefined).join(' and ') as Filter;
}

export function or(...filters: readonly Filter[]): Filter {
  return `(${filters.join(' or ')})` as Filter;
}

/** The query string, without the question mark. */
export function toQueryString(query: ODataQuery): string {
  const options: Record<string, string | undefined> = {
    $filter: query.filter,
    $select: query.select?.join(','),
    $expand: query.expand && `${query.expand.name}($select=${query.expand.select.join(',')})`,
    $orderby: query.orderBy?.join(','),
    $top: query.top?.toString(),
    $skip: query.skip?.toString(),
  };

  // Not URLSearchParams: it writes a space as "+", which only means a space in forms.
  return Object.entries(options)
    .filter(([, value]) => value !== undefined)
    .map(([name, value = '']) => `${name}=${encodeURIComponent(value)}`)
    .join('&');
}
