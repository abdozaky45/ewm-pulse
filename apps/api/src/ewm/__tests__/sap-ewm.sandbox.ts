import { AppConfig } from '../../shared/config/app-config';
import { AppError } from '../../shared/errors/app-error';
import { ODataEwmAdapter } from '../adapters/odata-ewm.adapter';
import type { Pages, SapEwmPort } from '../ports/sap-ewm.port';

const { CI, SAP_SANDBOX_API_KEY: apiKey } = process.env;
const isEnabled = Boolean(apiKey) && !CI;

/** Used when the list of warehouses can't be read. */
const FALLBACK_WAREHOUSE = 'WH01';
const LONG_AGO = new Date('2015-01-01T00:00:00Z');
/** These mean that we expect something of SAP that isn't so. Others can mean that it isn't offered. */
const WRONG_EXPECTATIONS = ['SAP_REQUEST_REJECTED', 'SAP_RESPONSE_INVALID'];

/**
 * Finds out what the sandbox really offers, and whether our picture of the APIs is right. Reads two
 * small pages of each. Run it with `pnpm test:sandbox`, and update `docs/sap/ewm-primer.md` with what it
 * reports.
 */
(isEnabled ? describe : describe.skip)('the SAP sandbox', () => {
  const report: string[] = [];
  let sap: SapEwmPort;
  let warehouseCode = FALLBACK_WAREHOUSE;

  beforeAll(async () => {
    const { baseUrl } = AppConfig.fromEnv({
      DATABASE_URL: 'postgresql://unused',
      REDIS_URL: 'redis://unused',
      SAP_ADAPTER: 'sandbox',
      SAP_SANDBOX_API_KEY: apiKey,
    }).sap;
    sap = new ODataEwmAdapter({
      name: 'sandbox',
      baseUrl,
      auth: { kind: 'apiKey', key: apiKey ?? '' },
      pageSize: 5,
    });

    const [first] = (await firstPages(sap.listWarehouses()).catch(() => [])).flat();
    warehouseCode = first?.warehouseCode ?? FALLBACK_WAREHOUSE;
  });

  afterAll(() => {
    process.stdout.write(`\nWarehouse ${warehouseCode}:\n${report.join('\n')}\n`);
  });

  const all = () => ({ warehouseCode });
  const changed = () => ({ warehouseCode, changedSince: LONG_AGO });

  it.each<[string, () => Pages<unknown>]>([
    ['warehouses', () => sap.listWarehouses()],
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
  ])('%s', async (name, list) => {
    const outcome = await firstPages(list()).then(
      (pages) => ({ result: `${String(pages.flat().length)} records`, isOurMistake: false }),
      describeFailure,
    );

    report.push(`  ${name.padEnd(32)}${outcome.result}`);
    expect(outcome).toMatchObject({ isOurMistake: false });
  });
});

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
