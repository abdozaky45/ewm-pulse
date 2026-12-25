import { addDays, countDays, isDay } from '@/shared/lib/days';
import { formatDays } from '@/shared/lib/format';

/** As the API calls them. */
export const RANGE_PRESETS = ['today', 'last7Days', 'last30Days'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

/** Whole days, of which the last one belongs to the range, too. */
export interface Days {
  readonly from: string;
  readonly to: string;
}
export type DateRange = { readonly preset: RangePreset } | Days;

export interface Filters {
  /** `undefined` for all warehouses. */
  readonly warehouseCode: string | undefined;
  readonly range: DateRange;
}

export const DEFAULT_PRESET: RangePreset = 'last7Days';

/** The limit of the API. */
export const MAX_DAYS = 366;
/** For hourly numbers. Also a limit of the API. */
export const MAX_DAYS_HOURLY = 14;

const WAREHOUSE = 'warehouse';
const RANGE = 'range';
const [FROM, TO] = ['from', 'to'];

/** Reads the address of the page. What it can't use is left out, because anybody can write an address. */
export function readFilters(params: URLSearchParams): Filters {
  const warehouseCode = params.get(WAREHOUSE) ?? '';
  return {
    // SAP has at most four characters for it.
    warehouseCode: /^.{1,4}$/.test(warehouseCode) ? warehouseCode : undefined,
    range: readRange(params),
  };
}

function readRange(params: URLSearchParams): DateRange {
  const days = { from: params.get(FROM) ?? '', to: params.get(TO) ?? '' };
  if (findProblem(days) === undefined) {
    return days;
  }
  const preset = RANGE_PRESETS.find((name) => name === params.get(RANGE));
  return { preset: preset ?? DEFAULT_PRESET };
}

/** What is wrong with a range, in words for whoever has typed it. */
export function findProblem({ from, to }: Days): string | undefined {
  if (!isDay(from) || !isDay(to)) {
    return 'Choose a first and a last day.';
  }
  if (from > to) {
    return 'The first day must not be after the last one.';
  }
  return countDays(from, to) > MAX_DAYS ? `Choose at most ${String(MAX_DAYS)} days.` : undefined;
}

/** The same address with other filters. Everything else in it stays. */
export function writeFilters(params: URLSearchParams, change: Partial<Filters>): URLSearchParams {
  const { warehouseCode, range } = { ...readFilters(params), ...change };
  const next = new URLSearchParams(params);
  for (const name of [WAREHOUSE, RANGE, FROM, TO]) {
    next.delete(name);
  }

  if (warehouseCode !== undefined) {
    next.set(WAREHOUSE, warehouseCode);
  }
  if (!('preset' in range)) {
    next.set(FROM, range.from);
    next.set(TO, range.to);
  } else if (range.preset !== DEFAULT_PRESET) {
    next.set(RANGE, range.preset);
  }
  return next;
}

/** The part of an address that a link to another page keeps, such as `?warehouse=WH01`. */
export function searchOf(params: URLSearchParams): string {
  const search = writeFilters(new URLSearchParams(), readFilters(params)).toString();
  return search && `?${search}`;
}

export function lengthOf(range: DateRange): number {
  return 'preset' in range ? DAYS_OF_PRESET[range.preset] : countDays(range.from, range.to);
}

const DAYS_OF_PRESET: Readonly<Record<RangePreset, number>> = {
  today: 1,
  last7Days: 7,
  last30Days: 30,
};

export const PRESET_LABELS: Readonly<Record<RangePreset, string>> = {
  today: 'Today',
  last7Days: 'Last 7 days',
  last30Days: 'Last 30 days',
};

/** For a button or a heading. */
export function labelOf(range: DateRange): string {
  return 'preset' in range ? PRESET_LABELS[range.preset] : formatDays(range.from, range.to);
}

/** For the end of a sentence, such as "Tasks confirmed in the last 7 days". */
export function describeRange(range: DateRange): string {
  if (!('preset' in range)) {
    const { from, to } = range;
    return from === to
      ? `on ${formatDays(from, to)}`
      : `between ${formatDays(from, from)} and ${formatDays(to, to)}`;
  }
  return range.preset === 'today' ? 'today' : `in the ${PRESET_LABELS[range.preset].toLowerCase()}`;
}

/** The range as the API takes it: there, `to` is the first day that does not belong to it any more. */
export function toRangeQuery(range: DateRange): { preset: RangePreset } | Days {
  return 'preset' in range ? range : { from: range.from, to: addDays(range.to, 1) };
}
