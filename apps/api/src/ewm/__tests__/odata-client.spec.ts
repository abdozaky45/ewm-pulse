import { Logger } from '@nestjs/common';
import { z } from 'zod';

import { AppError } from '../../shared/errors/app-error';
import { ODataClient, type ODataClientOptions } from '../adapters/odata/odata-client';

const RECORD = z.object({ Id: z.string() });
const QUERY = { orderBy: ['Id'] };

let fetchMock: jest.SpiedFunction<typeof fetch>;
let delays: number[];

beforeEach(() => {
  Logger.overrideLogger(false);
  // Every list ends with an empty answer.
  fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(() => answer());
  delays = [];
});

afterEach(() => {
  fetchMock.mockRestore();
});

function answer(...ids: string[]) {
  return Promise.resolve(Response.json({ value: ids.map((Id) => ({ Id })) }));
}

function link(next: string, ...ids: string[]) {
  const value = ids.map((Id) => ({ Id }));
  return Promise.resolve(Response.json({ value, '@odata.nextLink': next }));
}

function failure(status: number, body: string, headers: Record<string, string> = {}) {
  return Promise.resolve(new Response(body, { status, headers }));
}

function clientWith(options: Partial<ODataClientOptions> = {}): ODataClient {
  return new ODataClient({
    baseUrl: 'https://sap.example/base/',
    pageSize: 2,
    sleep: (ms) => Promise.resolve(delays.push(ms)),
    ...options,
  });
}

async function read(client = clientWith()): Promise<string[][]> {
  const pages: string[][] = [];
  for await (const page of client.pages('service/Things', QUERY, RECORD)) {
    pages.push(page.map(({ Id }) => Id));
  }
  return pages;
}

async function errorOf(reading: Promise<unknown>): Promise<AppError> {
  const error: unknown = await reading.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof AppError)) {
    throw new Error('expected an AppError');
  }
  return error;
}

const requestedUrls = () => fetchMock.mock.calls.map(([url]) => url as string);

describe('paging', () => {
  it('asks for the next page until one is empty', async () => {
    fetchMock
      .mockImplementationOnce(() => answer('1', '2'))
      .mockImplementationOnce(() => answer('3'));

    expect(await read()).toEqual([['1', '2'], ['3']]);
    expect(requestedUrls()).toEqual([
      'https://sap.example/base/service/Things?$orderby=Id&$top=2',
      'https://sap.example/base/service/Things?$orderby=Id&$top=2&$skip=2',
      'https://sap.example/base/service/Things?$orderby=Id&$top=2&$skip=3',
    ]);
  });

  it('gets the rest when SAP sends less than asked for, without a link', async () => {
    fetchMock
      .mockImplementationOnce(() => answer('1'))
      .mockImplementationOnce(() => answer('2'))
      .mockImplementationOnce(() => answer('3'));

    expect(await read()).toEqual([['1'], ['2'], ['3']]);
  });

  it('follows links with its own address, so that the key never goes to another host', async () => {
    fetchMock
      .mockImplementationOnce(() => link('https://evil.example/x?$skiptoken=a%20b', '1'))
      .mockImplementationOnce(() => link('Things?$skiptoken=c', '2'));

    expect(await read()).toEqual([['1'], ['2']]);
    expect(requestedUrls().slice(1)).toEqual([
      'https://sap.example/base/service/Things?$skiptoken=a%20b',
      'https://sap.example/base/service/Things?$skiptoken=c',
      'https://sap.example/base/service/Things?$orderby=Id&$top=2&$skip=2',
    ]);
  });

  it('gives up on a server that ignores $skip, instead of reading forever', async () => {
    fetchMock.mockImplementation(() => answer('1', '2', '3'));

    expect((await errorOf(read())).code).toBe('SAP_RESPONSE_INVALID');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('gives up on a link that leads back to the same page', async () => {
    fetchMock.mockImplementation(() => link('?$skiptoken=same', '1'));

    expect((await errorOf(read())).code).toBe('SAP_RESPONSE_INVALID');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('asks for nothing that nobody wants', async () => {
    fetchMock.mockImplementation(() => answer('1', '2'));

    for await (const page of clientWith().pages('service/Things', QUERY, RECORD)) {
      expect(page).toHaveLength(2);
      break;
    }

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('retries', () => {
  it.each([429, 500, 502, 503, 504])('tries again after %i', async (status) => {
    fetchMock
      .mockImplementationOnce(() => failure(status, ''))
      .mockImplementationOnce(() => answer('1'));

    expect(await read()).toEqual([['1']]);
  });

  it('tries again when the connection breaks', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockImplementationOnce(() => answer('1'));

    expect(await read()).toEqual([['1']]);
  });

  it('waits longer every time, and gives up after the last attempt', async () => {
    fetchMock.mockImplementation(() => failure(503, ''));

    expect((await errorOf(read())).code).toBe('SAP_UNAVAILABLE');
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const [first = 0, second = 0, third = 0] = delays;
    expect(delays).toHaveLength(3);
    expect(first).toBeGreaterThanOrEqual(250);
    expect(second).toBeGreaterThanOrEqual(500);
    expect(third).toBeGreaterThanOrEqual(1_000);
    expect(third).toBeLessThanOrEqual(2_000);
  });

  it('waits as long as SAP asks', async () => {
    fetchMock
      .mockImplementationOnce(() => failure(429, '', { 'retry-after': '7' }))
      .mockImplementationOnce(() => answer('1'));

    await read();

    expect(delays).toEqual([7_000]);
  });

  it('fails at once when SAP asks for more patience than that', async () => {
    fetchMock.mockImplementation(() => failure(429, '', { 'retry-after': '3600' }));

    expect((await errorOf(read())).code).toBe('SAP_TOO_MANY_REQUESTS');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([400, 401, 403, 404])('does not repeat a request that got %i', async (status) => {
    fetchMock.mockImplementation(() => failure(status, ''));

    await errorOf(read());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('failures', () => {
  it.each([
    [400, 'SAP_REQUEST_REJECTED'],
    [401, 'SAP_ACCESS_DENIED'],
    [403, 'SAP_ACCESS_DENIED'],
    [404, 'SAP_SERVICE_NOT_FOUND'],
    [302, 'SAP_RESPONSE_INVALID'],
  ])('%i from SAP is never our own status', async (status, code) => {
    fetchMock.mockImplementation(() => failure(status, '<html>Sign in</html>'));

    const error = await errorOf(read());

    expect(error).toMatchObject({ kind: 'unavailable', code });
    expect(error.diagnostics).toEqual({ resource: 'service/Things', status });
  });

  it.each([
    [
      'OData',
      { error: { code: 'X/001', message: 'Field Y is unknown' } },
      { sapCode: 'X/001', sapMessage: 'Field Y is unknown' },
    ],
    [
      "the sandbox's gateway",
      { fault: { faultstring: 'Invalid ApiKey', detail: { errorcode: 'oauth.v2.InvalidApiKey' } } },
      { sapCode: 'oauth.v2.InvalidApiKey', sapMessage: 'Invalid ApiKey' },
    ],
  ])('logs the reason in the format of %s, and does not send it', async (_, body, reason) => {
    fetchMock.mockImplementation(() => failure(401, JSON.stringify(body)));

    const error = await errorOf(read());

    expect(error.diagnostics).toMatchObject(reason);
    expect(error.message).not.toContain(reason.sapMessage);
  });

  it('gives up when SAP takes too long', async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(init.signal?.reason as Error);
          });
        }),
    );

    const error = await errorOf(read(clientWith({ timeoutMs: 10, maxAttempts: 1 })));

    expect(error.code).toBe('SAP_TIMEOUT');
  });

  it.each([
    ['HTML', '<html></html>'],
    ['something else in JSON', '{"d":{"results":[]}}'],
  ])('rejects %s in place of a collection', async (_, body) => {
    fetchMock.mockImplementation(() => failure(200, body));

    expect((await errorOf(read())).code).toBe('SAP_RESPONSE_INVALID');
  });

  it('names a field with a wrong value, but not the value', async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(Response.json({ value: [{ Id: 'fine' }, { Id: 4711 }] })),
    );

    const { code, diagnostics } = await errorOf(read());

    expect(code).toBe('SAP_RESPONSE_INVALID');
    expect(diagnostics).toMatchObject({ problems: ['1.Id: invalid_type'] });
    expect(JSON.stringify(diagnostics)).not.toContain('4711');
  });
});
