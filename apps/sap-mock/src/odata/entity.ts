/** The types that the emulated services use. A `dateTime` is a string without milliseconds. */
export type FieldType = 'string' | 'number' | 'boolean' | 'date' | 'dateTime' | 'guid';

export type Value = string | number | boolean | null;
export type Row = Readonly<Record<string, Value>>;

/** One entity set, such as `WarehouseTask`. */
export interface EntitySet {
  readonly name: string;
  readonly key: readonly string[];
  /** Fields that SAP has but the mock doesn't are rejected in queries, instead of being empty. */
  readonly fields: Readonly<Record<string, FieldType>>;
  readonly rows: (now: Date) => readonly Row[];
  /** Has `@odata.etag` and `SAP__Messages`, as entities that can be changed do. */
  readonly isEditable?: boolean;
  /** Related entities that `$expand` can add, by the name of the property. */
  readonly expandable?: Readonly<Record<string, Relation>>;
}

export interface Relation {
  readonly target: EntitySet;
  /** Fields that have the same name and value on both sides. */
  readonly on: readonly string[];
}

/** A service is one address with some entity sets below it. */
export interface Service {
  /** From `/sap/opu/odata4/sap/` on. */
  readonly path: string;
  readonly entitySets: readonly EntitySet[];
}
