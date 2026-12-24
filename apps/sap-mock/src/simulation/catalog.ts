import { randomFor } from './random.ts';

export const SIZES = {
  small: { warehouses: 2, palletsPerDay: 8, products: 20 },
  medium: { warehouses: 3, palletsPerDay: 32, products: 80 },
  large: { warehouses: 4, palletsPerDay: 80, products: 200 },
} as const;
export type Size = keyof typeof SIZES;

/**
 * How pallets move through the rack: goods that arrive on one day share a group of bins, are picked a
 * week later, and leave the bins free for the group's next turn. So a bin never holds two pallets, and
 * the state of a bin follows from the date alone.
 */
export const DAYS_IN_RACK = 7;
export const BIN_GROUPS = 10;

export const STORAGE_TYPES = {
  rack: '0010',
  shelf: '0020',
  goodsReceipt: '9010',
  goodsIssue: '9020',
} as const;

export interface Place {
  readonly storageType: string;
  readonly section: string;
  readonly bin: string;
}

export const GOODS_RECEIPT: Place = {
  storageType: STORAGE_TYPES.goodsReceipt,
  section: '',
  bin: 'RECEIVING',
};
export const GOODS_ISSUE: Place = {
  storageType: STORAGE_TYPES.goodsIssue,
  section: '',
  bin: 'SHIPPING',
};

export interface Product {
  readonly code: string;
  readonly kilograms: number;
  readonly perPallet: number;
  /** `undefined` for goods that don't expire. */
  readonly shelfLifeDays: number | undefined;
}

export interface Warehouse {
  readonly index: number;
  readonly code: string;
  /** For arriving pallets, one group per day of the cycle. */
  readonly rack: readonly (readonly Place[])[];
  /** For goods that are always there. */
  readonly shelves: readonly Place[];
  /** The first bins of a rack group take arriving pallets, the others those moved later. */
  readonly palletsPerDay: {
    readonly average: number;
    readonly most: number;
    readonly moved: number;
  };
}

export interface Catalog {
  readonly seed: number;
  readonly warehouses: readonly Warehouse[];
  readonly products: readonly Product[];
}

export function createCatalog(seed: number, size: Size): Catalog {
  const { warehouses, products } = SIZES[size];
  return {
    seed,
    warehouses: Array.from({ length: warehouses }, (_, index) => createWarehouse(index, size)),
    products: Array.from({ length: products }, (_, index) => createProduct(seed, index)),
  };
}

function createWarehouse(index: number, size: Size): Warehouse {
  const average = SIZES[size].palletsPerDay;
  const most = Math.ceil(average * 1.35);
  const moved = Math.ceil(most * 0.2);

  return {
    index,
    code: `WH${number(index + 1, 2)}`,
    rack: Array.from({ length: BIN_GROUPS }, (_, group) =>
      Array.from({ length: most + moved }, (_, position) =>
        createBin(STORAGE_TYPES.rack, group, position),
      ),
    ),
    shelves: Array.from({ length: (most + moved) * 8 }, (_, position) =>
      createBin(STORAGE_TYPES.shelf, Math.floor(position / 40), position % 40),
    ),
    palletsPerDay: { average, most, moved },
  };
}

/** Bins are called `type-aisle-stack-level`, with four levels per stack. */
function createBin(storageType: string, aisle: number, position: number): Place {
  const stack = Math.floor(position / 4) + 1;
  const level = (position % 4) + 1;
  return {
    storageType,
    // The lower levels are easier to reach.
    section: level <= 2 ? '0001' : '0002',
    bin: [storageType, number(aisle + 1, 2), number(stack, 2), level].join('-'),
  };
}

function createProduct(seed: number, index: number): Product {
  const random = randomFor(seed, 'product', index);
  return {
    code: `PRODUCT-${number(index + 1, 4)}`,
    kilograms: random.integer(2, 48) / 4,
    perPallet: random.integer(2, 20) * 12,
    shelfLifeDays: random.chance(0.4) ? random.integer(6, 24) * 30 : undefined,
  };
}

function number(value: number, digits: number): string {
  return String(value).padStart(digits, '0');
}
