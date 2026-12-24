import { isSandboxEnabled } from '../../../test/sandbox/is-enabled';
import { AppConfig } from '../../shared/config/app-config';
import { AppError } from '../../shared/errors/app-error';
import { ODataEwmAdapter } from '../adapters/odata-ewm.adapter';
import { authHeaders } from '../adapters/odata/sap-auth';
import { SAP_RESOURCES } from '../adapters/sap-resources';
import type { Pages, SapEwmPort } from '../ports/sap-ewm.port';
import { type Probe, probeEntitySet } from './probe-entity-set';

type Name = keyof typeof SAP_RESOURCES;

const apiKey = process.env.SAP_SANDBOX_API_KEY;

const NAMES = Object.keys(SAP_RESOURCES) as Name[];
const LONG_AGO = new Date('2015-01-01T00:00:00Z');
/** These mean that we expect something of SAP that isn't so. Others can mean that it isn't offered. */
const WRONG_EXPECTATIONS = ['SAP_REQUEST_REJECTED', 'SAP_RESPONSE_INVALID'];

/**
 * Finds out what the sandbox really offers, and whether our picture of the APIs is right. Run it with
 * `pnpm test:sandbox`, and update `docs/sap/ewm-primer.md` with what it reports.
 */
(isSandboxEnabled() ? describe : describe.skip)('the SAP sandbox', () => {
  const auth = { kind: 'apiKey', key: apiKey ?? '' } as const;
  const report: string[] = [];
  const probes = new Map<Name, Probe>();
  let sap: SapEwmPort;
  let warehouseCode: string;

  beforeAll(async () => {
    const { baseUrl } = AppConfig.fromEnv({
      DATABASE_URL: 'postgresql://unused',
      REDIS_URL: 'redis://unused',
      SAP_ADAPTER: 'sandbox',
      SAP_SANDBOX_API_KEY: apiKey,
    }).sap;
    sap = new ODataEwmAdapter({ name: 'sandbox', baseUrl, auth, pageSize: 5 });

    // One after the other, because the sandbox refuses more than a few requests at once.
    for (const name of NAMES) {
      probes.set(name, await probeEntitySet(baseUrl, name, authHeaders(auth)));
    }
    // Any record will do: the sandbox may offer orders, but not the list of warehouses.
    const [known] = [...probes.values()].flatMap(({ records }) => records.map(warehouseOf));
    warehouseCode = known ?? 'none';
  });

  afterAll(() => {
    const rows = NAMES.map((name) => rowOf(name, probes.get(name)));
    const header = row('', 'records', '$orderby', '$skip/$top', 'changed since', 'finished since');
    process.stdout.write(
      `\n${[header, ...rows].join('\n')}\n\nThe adapter, for warehouse ${warehouseCode}:\n${report.join('\n')}\n`,
    );
  });

  it.each(NAMES)('%s: accepts the query options we use, if it is offered', (name) => {
    const { refusal, orderBy, paging, changedSince, finishedSince } = probes.get(name) ?? {};

    // Only these two say that SAP doesn't offer it. After any other failure we don't know.
    expect(refusal ?? 'rejected: 404').toMatch(/^rejected: 40[34]/);
    for (const verdict of [orderBy, paging, changedSince, finishedSince]) {
      expect(verdict).not.toMatch(/^(wrong|rejected)/);
    }
  });

  const all = () => ({ warehouseCode });
  const changed = () => ({ warehouseCode, changedSince: LONG_AGO });

  it.each<[string, () => Pages<unknown>]>([
    ['warehouses', () => sap.listWarehouses()],
    ['storage types', () => sap.listStorageTypes(all())],
    ['storage bins', () => sap.listStorageBins(all())],
    ['storage bins, only changes', () => sap.listStorageBins(changed())],
    ['warehouse orders', () => sap.listWarehouseOrders(all())],
    ['warehouse orders, only changes', () => sap.listWarehouseOrders(changed())],
    ['warehouse tasks', () => sap.listWarehouseTasks(all())],
    ['warehouse tasks, only changes', () => sap.listWarehouseTasks(changed())],
    ['physical stock', () => sap.listPhysicalStock(all())],
    ['inbound', () => sap.listDeliveryOrders({ ...all(), direction: 'inbound' })],
    ['inbound, only changes', () => sap.listDeliveryOrders({ ...changed(), direction: 'inbound' })],
    ['outbound', () => sap.listDeliveryOrders({ ...all(), direction: 'outbound' })],
    [
      'outbound, only changes',
      () => sap.listDeliveryOrders({ ...changed(), direction: 'outbound' }),
    ],
  ])('the adapter reads %s', async (name, list) => {
    const outcome = await firstPages(list()).then(
      (pages) => ({ result: `${String(pages.flat().length)} records`, isOurMistake: false }),
      describeFailure,
    );

    report.push(`  ${name.padEnd(32)}${outcome.result}`);
    expect(outcome).toMatchObject({ isOurMistake: false });
  });
});

function row(...cells: readonly string[]): string {
  return `  ${cells.map((cell) => cell.padEnd(18)).join('')}`.trimEnd();
}

function rowOf(name: Name, probe: Probe | undefined): string {
  if (probe?.refusal !== undefined) {
    return row(name, probe.refusal);
  }
  const { records = [], orderBy = '-', paging = '-' } = probe ?? {};
  const { changedSince = '-', finishedSince = '-' } = probe ?? {};
  return row(name, String(records.length), orderBy, paging, changedSince, finishedSince);
}

function warehouseOf(record: Readonly<Record<string, unknown>>): string {
  return String(record.EWMWarehouse);
}

async function firstPages<T>(pages: Pages<T>): Promise<(readonly T[])[]> {
  const read: (readonly T[])[] = [];
  for await (const page of pages) {
    read.push(page);
    if (read.length === 2) {
      break;
    }
  }
  return read;
}

function describeFailure(error: unknown): { result: string; isOurMistake: boolean } {
  if (!(error instanceof AppError)) {
    throw error;
  }
  const { status, sapCode, sapMessage, problems } = error.diagnostics ?? {};
  return {
    result: `${error.code} ${JSON.stringify({ status, sapCode, sapMessage, problems })}`,
    // 401 means that the key is wrong.
    isOurMistake: WRONG_EXPECTATIONS.includes(error.code) || status === 401,
  };
}
