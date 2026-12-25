import { useSearchParams } from 'react-router';

import {
  type DateRange,
  type Filters,
  readFilters,
  searchOf,
  writeFilters,
} from '../lib/filter-params';

interface FilterState extends Filters {
  setWarehouseCode: (warehouseCode: string | undefined) => void;
  setRange: (range: DateRange) => void;
}

/** What the user looks at. It is kept in the address, so it can be shared, and "back" undoes a change. */
export function useFilters(): FilterState {
  const [params, setParams] = useSearchParams();

  return {
    ...readFilters(params),
    setWarehouseCode: (warehouseCode) => {
      setParams((current) => writeFilters(current, { warehouseCode }));
    },
    setRange: (range) => {
      setParams((current) => writeFilters(current, { range }));
    },
  };
}

/** For links to other pages, which show the same warehouse and time. */
export function useFilterSearch(): string {
  const [params] = useSearchParams();
  return searchOf(params);
}
