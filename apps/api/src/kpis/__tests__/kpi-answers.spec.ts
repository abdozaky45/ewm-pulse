import { testConfig } from '../../../test/support/test-app';
import type { DataVersions, Freshness, GetFreshnessUseCase } from '../../sync';
import { KpiAnswers, type KpiDefinition, type KpiQuery } from '../application/kpi-answers';
import type { KpiCache } from '../ports/kpi-cache.port';

const START = new Date('2026-03-18T12:00:00Z');
const KPI: KpiDefinition = { name: 'test', entities: ['warehouseTasks'] };

let now: Date;
let version: string | undefined;
let freshness: Freshness;
let kept: Map<string, object>;
const calculate = jest.fn();

beforeEach(() => {
  now = START;
  version = 'v1';
  freshness = { asOf: later(-60), lateAfter: later(60) };
  kept = new Map();
  calculate.mockImplementation(() =>
    Promise.resolve({ number: calculate.mock.calls.length, until: now }),
  );
});

function later(seconds: number): Date {
  return new Date(START.getTime() + seconds * 1000);
}

function ask(query: KpiQuery = {}, kpi: KpiDefinition = KPI) {
  const cache: KpiCache = {
    find: (key) => Promise.resolve(kept.get(key) as never),
    keep: (key, answer) => {
      kept.set(key, answer);
      return Promise.resolve();
    },
  };
  const versions: DataVersions = {
    read: () => Promise.resolve(version),
    renew: () => Promise.resolve(),
  };
  const answers = new KpiAnswers(
    { listCodes: () => Promise.resolve(['WH01', 'WH02']) },
    { execute: () => Promise.resolve(freshness) } as unknown as GetFreshnessUseCase,
    versions,
    cache,
    { now: () => now },
    testConfig({ TIME_ZONE: 'Europe/Berlin' }),
  );
  return answers.answer<{ number: number }>(kpi, query, calculate);
}
const numberOf = async (...question: Parameters<typeof ask>) => (await ask(...question)).number;

describe('what is calculated', () => {
  it('is about all warehouses and the default range, in the time zone of the settings', async () => {
    await ask({}, { ...KPI, defaultPreset: 'today' });

    expect(calculate).toHaveBeenCalledWith({
      warehouseCodes: ['WH01', 'WH02'],
      range: { from: new Date('2026-03-17T23:00:00Z'), to: START, timeZone: 'Europe/Berlin' },
      now: START,
    });
  });

  it('is about what was asked for', async () => {
    await ask({ warehouseCode: 'WH02', preset: 'today', timeZone: 'UTC' });

    expect(calculate).toHaveBeenCalledWith({
      warehouseCodes: ['WH02'],
      range: { from: new Date('2026-03-18T00:00:00Z'), to: START, timeZone: 'UTC' },
      now: START,
    });
  });

  it('is nothing for a warehouse that does not exist', async () => {
    await expect(ask({ warehouseCode: 'WH03' })).rejects.toMatchObject({
      kind: 'notFound',
      code: 'WAREHOUSE_NOT_FOUND',
    });
    expect(kept.size).toBe(0);
  });
});

describe('freshness', () => {
  it('is part of the answer', async () => {
    expect(await ask()).toEqual({
      number: 1,
      until: START,
      asOf: later(-60),
      stale: false,
      timeZone: 'Europe/Berlin',
    });
  });

  it('is stale while something was never synced', async () => {
    freshness = { asOf: null, lateAfter: null };

    expect(await ask()).toMatchObject({ asOf: null, stale: true });
  });

  it('gets stale while the answer is in the cache', async () => {
    expect(await ask()).toMatchObject({ number: 1, stale: false });
    now = later(60);
    expect(await ask()).toMatchObject({ number: 1, stale: false });
    now = later(61);
    expect(await ask()).toMatchObject({ number: 1, stale: true });
  });
});

describe('the cache', () => {
  it('answers the same question once, although time goes on', async () => {
    expect(await numberOf()).toBe(1);
    now = later(30);
    expect(await numberOf()).toBe(1);
  });

  it('ends with the next sync', async () => {
    expect(await numberOf()).toBe(1);
    version = 'v2';
    expect(await numberOf()).toBe(2);
  });

  it.each<[string, Parameters<typeof ask>]>([
    ['another KPI', [{}, { ...KPI, name: 'other' }]],
    ['another option', [{}, { ...KPI, options: { top: 5 } }]],
    ['another warehouse', [{ warehouseCode: 'WH01' }]],
    ['another range', [{ preset: 'today' }]],
    ['another beginning', [{ from: later(-1000) }]],
    ['another time zone', [{ timeZone: 'UTC' }]],
  ])('knows that %s is another question', async (_, question) => {
    await ask();

    expect(await numberOf(...question)).toBe(2);
  });

  it('does not take yesterday for today', async () => {
    now = new Date('2026-03-18T22:59:59Z');
    expect(await numberOf({ preset: 'today' })).toBe(1);
    now = new Date('2026-03-18T23:00:01Z');
    expect(await numberOf({ preset: 'today' })).toBe(2);
  });

  it('is not used while nobody knows whether the data has changed', async () => {
    version = undefined;

    expect(await numberOf()).toBe(1);
    expect(await numberOf()).toBe(2);
    expect(kept.size).toBe(0);
  });
});
