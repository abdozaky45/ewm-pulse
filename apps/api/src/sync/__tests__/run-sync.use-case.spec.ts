import { Logger } from '@nestjs/common';

import { type EwmRecords, InMemoryEwmAdapter } from '../../../test/support/in-memory-ewm.adapter';
import { testConfig } from '../../../test/support/test-app';
import type { ChangedSinceQuery, StorageBin } from '../../ewm';
import { Errors } from '../../shared/errors/errors';
import { EntitySyncs } from '../application/entity-syncs';
import { type RunSyncCommand, RunSyncUseCase } from '../application/run-sync.use-case';
import { SyncEntityUseCase } from '../application/sync-entity.use-case';
import type { DataVersions } from '../ports/data-versions.port';
import { IncompleteJobError } from '../ports/queue.port';
import {
  inMemoryStores,
  InMemoryRuns,
  InMemoryWatermarks,
  NO_TRANSACTIONS,
} from './support/in-memory-sync';

const MINUTE = 60_000;
const START = new Date('2026-03-18T12:00:00Z');
const BINS: RunSyncCommand = { entity: 'storageBins', warehouseCode: 'WH01', mode: 'delta' };
const KEY = { adapter: 'in-memory', entity: 'storageBins', warehouseCode: 'WH01' } as const;

const bin = (binCode: string, changedAt: Date | null, warehouseCode = 'WH01'): StorageBin => ({
  warehouseCode,
  binCode,
  storageTypeCode: '0010',
  storageSectionCode: null,
  isEmpty: true,
  isFull: false,
  isBlockedForPutaway: false,
  isBlockedForRemoval: false,
  isBlockedForInventory: false,
  weightUnit: null,
  usedWeight: 0,
  maxWeight: null,
  lastMovementAt: null,
  changedAt,
});

let now: Date;
let stores: ReturnType<typeof inMemoryStores>;
let runs: InMemoryRuns;
let watermarks: InMemoryWatermarks;
/** What was announced, in the order in which it was. */
let announced: string[];
const versions: DataVersions = {
  renew: (entity) => {
    announced.push(entity);
    return Promise.resolve();
  },
  read: () => Promise.resolve(announced.join()),
};

beforeEach(() => {
  Logger.overrideLogger(false);
  now = START;
  stores = inMemoryStores();
  runs = new InMemoryRuns();
  watermarks = new InMemoryWatermarks();
  announced = [];
});

/** SAP with these records. What is stored stays when a test asks for another one. */
function connectTo(records: EwmRecords) {
  const sap = new InMemoryEwmAdapter(records);
  const listStorageBins = jest.spyOn(sap, 'listStorageBins');
  const config = testConfig();
  const clock = { now: () => now };
  const syncs = new EntitySyncs(sap, stores, config);
  const run = new RunSyncUseCase(
    sap,
    syncs,
    runs,
    watermarks,
    versions,
    NO_TRANSACTIONS,
    clock,
    config,
  );
  return {
    sap,
    run,
    syncEntity: new SyncEntityUseCase(sap, stores, runs, run, clock),
    questions: () => listStorageBins.mock.calls.map(([query]): ChangedSinceQuery => query),
  };
}

const later = (minutes: number) => new Date(START.getTime() + minutes * MINUTE);
const lastRun = () => runs.all.at(-1);

describe('a run', () => {
  it('reads everything first, and then only changes, with an overlap of five minutes', async () => {
    const { run, questions } = connectTo({ storageBins: [bin('A', later(-30))] });

    await run.execute(BINS);
    now = later(10);
    await run.execute(BINS);

    expect(questions()).toEqual([
      { warehouseCode: 'WH01' },
      { warehouseCode: 'WH01', changedSince: later(-35) },
    ]);
    expect(runs.all.map(({ mode }) => mode)).toEqual(['full', 'delta']);
  });

  it('counts what it received, wrote, skipped and removed', async () => {
    await connectTo({
      storageBins: [bin('A', later(-30)), bin('B', later(-20)), bin('C', null)],
    }).run.execute(BINS);
    expect(lastRun()?.outcome?.counts).toEqual({ fetched: 3, stored: 3, skipped: 0, deleted: 0 });

    now = later(10);
    await connectTo({
      storageBins: [{ ...bin('A', later(5)), isEmpty: false }, bin('B', later(-20))],
    }).run.execute({ ...BINS, mode: 'full' });

    expect(lastRun()?.outcome).toMatchObject({
      counts: { fetched: 2, stored: 1, skipped: 1, deleted: 1 },
      finishedAt: now,
    });
    expect(lastRun()?.outcome?.error).toBeUndefined();
    expect(stores.storageBins.live().toSorted()).toEqual(['A', 'B']);
  });

  it('never takes a record for deleted because it is not among the changes', async () => {
    const bins = [bin('A', later(-30)), bin('B', later(-60 * 24))];
    await connectTo({ storageBins: bins }).run.execute(BINS);

    now = later(10);
    await connectTo({ storageBins: bins }).run.execute(BINS);

    expect(lastRun()?.outcome?.counts).toEqual({ fetched: 1, stored: 0, skipped: 1, deleted: 0 });
    expect(stores.storageBins.live()).toHaveLength(2);
  });

  it('does not touch the records of other warehouses', async () => {
    const other = { ...BINS, warehouseCode: 'WH02' };
    const { run } = connectTo({
      storageBins: [bin('A', START), bin('B', START, 'WH02')],
    });
    await run.execute(BINS);
    await run.execute(other);

    now = later(10);
    await connectTo({}).run.execute({ ...other, mode: 'full' });

    expect(stores.storageBins.live()).toEqual(['A']);
  });

  it('reads all bins again after a day, because some changes are not marked as such', async () => {
    const { run } = connectTo({ storageBins: [bin('A', later(-30))] });
    await run.execute(BINS);

    now = later(24 * 60 - 1);
    await run.execute(BINS);
    now = later(24 * 60);
    await run.execute(BINS);
    now = later(24 * 60 + 10);
    await run.execute(BINS);

    expect(runs.all.map(({ mode }) => mode)).toEqual(['full', 'delta', 'full', 'delta']);
  });

  it('always reads the whole stock, and keeps a snapshot of it', async () => {
    const { run } = connectTo({});
    const command = { entity: 'physicalStock', warehouseCode: 'WH01', mode: 'delta' } as const;

    await run.execute(command);
    now = later(30);
    await run.execute(command);

    expect(runs.all.map(({ mode }) => mode)).toEqual(['full', 'full']);
    expect(stores.snapshots).toEqual([
      { warehouseCode: 'WH01', takenAt: START },
      { warehouseCode: 'WH01', takenAt: later(30) },
    ]);
  });
});

describe('a run that fails', () => {
  const DOWN = Errors.unavailable('SAP cannot be reached.', { diagnostics: { host: 'secret' } });

  it('says why, and leaves the watermark where it was', async () => {
    const { run, sap } = connectTo({ storageBins: [bin('A', later(-30))] });
    await run.execute(BINS);
    const before = await watermarks.find(KEY);
    expect(before?.highWaterMark).toEqual(later(-30));

    now = later(10);
    sap.failure = DOWN;
    await expect(run.execute(BINS)).rejects.toBe(DOWN);

    expect(lastRun()?.outcome).toMatchObject({
      error: 'SAP cannot be reached.',
      errorCode: DOWN.code,
    });
    expect(await watermarks.find(KEY)).toEqual(before);
  });

  it('does not tell users about mistakes in our own code', async () => {
    stores.storageBins.failure = new Error('column "x" does not exist');
    const { run } = connectTo({ storageBins: [bin('A', START)] });

    await expect(run.execute(BINS)).rejects.toThrow('column "x"');

    expect(lastRun()?.outcome).toMatchObject({
      error: 'Something went wrong on our side. The log says more.',
      errorCode: 'INTERNAL_ERROR',
    });
    expect(await watermarks.find(KEY)).toBeUndefined();
  });

  it('stops between two pages when it is told to', async () => {
    const bins = Array.from({ length: 250 }, (_, index) => bin(String(index), START));
    const { run } = connectTo({ storageBins: bins });
    const stopped = Errors.unavailable('The API is stopping.');

    const running = run.execute({ ...BINS, signal: AbortSignal.abort(stopped) });

    await expect(running).rejects.toBe(stopped);
    expect(lastRun()?.outcome).toMatchObject({
      error: 'The API is stopping.',
      counts: { fetched: 100, stored: 100 },
    });
  });
});

describe('announcing that the data has changed', () => {
  it('comes after everything else', async () => {
    const { run } = connectTo({ physicalStock: [] });
    const unfinished: string[] = [];
    jest.spyOn(stores.physicalStock, 'removeDailyTotalsBefore').mockImplementation(() => {
      unfinished.push(...announced);
      return Promise.resolve();
    });

    await run.execute({ entity: 'physicalStock', warehouseCode: 'WH01', mode: 'delta' });

    expect(unfinished).toEqual([]);
    expect(announced).toEqual(['physicalStock']);
  });

  it('also happens after a failure, because some pages may be stored', async () => {
    const { run, sap } = connectTo({});
    sap.failure = Errors.unavailable('SAP cannot be reached.');

    await expect(run.execute(BINS)).rejects.toBe(sap.failure);

    expect(announced).toEqual(['storageBins']);
  });

  it('may fail without harm', async () => {
    const renew = jest.spyOn(versions, 'renew').mockRejectedValueOnce(new Error('no Redis'));

    await connectTo({ storageBins: [bin('A', START)] }).run.execute(BINS);

    expect(renew).toHaveBeenCalledTimes(1);
    expect(lastRun()?.outcome?.error).toBeUndefined();
  });
});

it('does not continue from the watermark of another system', async () => {
  const { run } = connectTo({ storageBins: [bin('A', START)] });
  await watermarks.save(
    { ...KEY, adapter: 'other' },
    { highWaterMark: START, lastFullSyncAt: START },
  );

  await run.execute(BINS);

  expect(lastRun()?.mode).toBe('full');
});

describe('syncing an entity', () => {
  const JOB = { entity: 'storageBins', mode: 'delta' } as const;
  const warehouses = [{ warehouseCode: 'WH01' }, { warehouseCode: 'WH02' }];

  it('makes one run for each warehouse', async () => {
    const { syncEntity } = connectTo({ warehouses });
    await syncEntity.execute({ entity: 'warehouses', mode: 'full' });

    await syncEntity.execute(JOB);

    expect(runs.all.map(({ entity, warehouseCode }) => [entity, warehouseCode])).toEqual([
      ['warehouses', null],
      ['storageBins', 'WH01'],
      ['storageBins', 'WH02'],
    ]);
  });

  it('asks SAP for the warehouses while none are stored', async () => {
    await connectTo({ warehouses }).syncEntity.execute(JOB);

    expect(runs.all.map(({ warehouseCode }) => warehouseCode)).toEqual(['WH01', 'WH02']);
  });

  it('writes a failed run when it cannot find out which warehouses there are', async () => {
    const { syncEntity, sap } = connectTo({ warehouses });
    sap.failure = Errors.unavailable('SAP cannot be reached.');

    await expect(syncEntity.execute(JOB)).rejects.toBe(sap.failure);

    expect(runs.all).toEqual([
      expect.objectContaining({
        entity: 'storageBins',
        warehouseCode: null,
        outcome: expect.objectContaining({ error: 'SAP cannot be reached.' }) as unknown,
      }),
    ]);
  });

  it('is not up to date without any warehouse', async () => {
    await expect(connectTo({}).syncEntity.execute(JOB)).rejects.toMatchObject({
      code: 'SAP_NO_WAREHOUSES',
    });
  });

  it('goes on with the other warehouses after a failure, and names the failed ones', async () => {
    const { syncEntity, sap } = connectTo({ warehouses });
    jest.spyOn(sap, 'listStorageBins').mockImplementation((query) => {
      if (query.warehouseCode === 'WH01') {
        throw Errors.unavailable('SAP took too long to answer.');
      }
      return InMemoryEwmAdapter.prototype.listStorageBins.call(sap, query);
    });

    const failure: unknown = await syncEntity.execute(JOB).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(IncompleteJobError);
    expect(failure).toMatchObject({ remaining: { ...JOB, warehouseCodes: ['WH01'] } });
    expect(runs.all.map(({ outcome }) => outcome?.error)).toEqual([
      'SAP took too long to answer.',
      undefined,
    ]);
  });

  it('does only the warehouses that it is given', async () => {
    await connectTo({ warehouses }).syncEntity.execute({ ...JOB, warehouseCodes: ['WH02'] });

    expect(runs.all.map(({ warehouseCode }) => warehouseCode)).toEqual(['WH02']);
  });
});
