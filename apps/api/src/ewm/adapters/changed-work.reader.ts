import type { ChangedSinceQuery, Pages } from '../ports/sap-ewm.port';
import { and, eq, type Filter, since } from './odata/odata-query';

interface WorkFields<T> {
  /** SAP's field for the last change. */
  readonly changedAt: string;
  /** SAP's field for the confirmation, which is also the time of a cancellation. */
  readonly finishedAt: string;
  readonly numberOf: (record: T) => string;
}

/**
 * Reads tasks or orders. SAP can confirm or cancel them later than their last change says, by more than an
 * hour. So reading the changes takes two steps: what changed, then what was finished without a change.
 */
export async function* readChangedWork<T>(
  read: (filter: Filter) => Pages<T>,
  { warehouseCode, changedSince }: ChangedSinceQuery,
  { changedAt, finishedAt, numberOf }: WorkFields<T>,
): AsyncGenerator<readonly T[], void, undefined> {
  const inWarehouse = eq('EWMWarehouse', warehouseCode);
  if (!changedSince) {
    yield* read(inWarehouse);
    return;
  }

  const alreadyRead = new Set<string>();
  for await (const page of read(and(inWarehouse, since(changedAt, changedSince)))) {
    for (const record of page) {
      alreadyRead.add(numberOf(record));
    }
    yield page;
  }
  for await (const page of read(and(inWarehouse, since(finishedAt, changedSince)))) {
    const missed = page.filter((record) => !alreadyRead.has(numberOf(record)));
    if (missed.length > 0) {
      yield missed;
    }
  }
}
