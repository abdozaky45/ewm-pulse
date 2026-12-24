import { SAP_RESOURCES } from '../adapters/sap-resources';
import { ENTITY_SETS, probeEntitySet } from './probe-entity-set';
import { startSapMock, type TestSapMock } from '../../../test/support/sap-mock';

let sap: TestSapMock;

beforeAll(async () => {
  sap = await startSapMock(new Date('2026-03-18T12:00:00Z'));
});

beforeEach(() => {
  sap.intercept = undefined;
});

afterAll(() => sap.close());

/** Nobody can check what the probe says about the real sandbox, so it has to prove itself here. */
it.each(Object.keys(SAP_RESOURCES) as (keyof typeof SAP_RESOURCES)[])(
  'finds that everything works for %s',
  async (name) => {
    const probe = await probeEntitySet(sap.baseUrl, name);

    expect(probe).toMatchObject({
      refusal: undefined,
      orderBy: 'works',
      // The small mock has only two warehouses.
      paging: name === 'warehouses' ? 'too few records' : 'works',
      changedSince: ENTITY_SETS[name].changedAt === undefined ? 'no such field' : 'works',
    });
    expect(probe.records.length).toBeGreaterThan(0);
  },
);

it.each([
  ['$orderby', 'orderBy'],
  ['$skip', 'paging'],
  ['$filter', 'changedSince'],
])('notices a server that ignores %s', async (option, verdict) => {
  sap.intercept = (request) => {
    const [path = '', query = ''] = (request.url ?? '').split('?');
    const options = query.split('&').filter((it) => !it.startsWith(`${option}=`));
    request.url = `${path}?${options.join('&')}`;
    return false;
  };

  expect(await probeEntitySet(sap.baseUrl, 'warehouseTasks')).toHaveProperty(verdict, 'wrong');
});

it('tells a refused option from a refused entity set', async () => {
  sap.intercept = (request, response) => {
    const isRefused = request.url?.includes('$filter') === true;
    if (isRefused) {
      response.writeHead(400).end('{"error":{"code":"X/1","message":"Not filterable"}}');
    }
    return isRefused;
  };
  expect(await probeEntitySet(sap.baseUrl, 'warehouseTasks')).toMatchObject({
    refusal: undefined,
    orderBy: 'works',
    changedSince: 'rejected: 400 X/1 Not filterable',
  });

  const elsewhere = await probeEntitySet(`${sap.baseUrl}/wrong`, 'warehouseTasks');
  expect(elsewhere).toMatchObject({ refusal: expect.stringContaining('rejected: 404') as string });
});
