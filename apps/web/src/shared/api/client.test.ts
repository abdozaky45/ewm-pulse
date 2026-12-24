import { beforeEach, describe, expect, expectTypeOf, it, type MockInstance, vi } from 'vitest';

import {
  errorResponse,
  jsonResponse,
  paginatedResponse,
  successResponse,
} from '@/test/api-responses';

import { ApiError } from './api-error';
import { createApiClient } from './client';

interface Bin {
  readonly id: string;
}
interface Pagination {
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
}
interface JsonBody<T> {
  content: { 'application/json': T };
}

/** Routes in the shape that openapi-typescript generates. */
interface SamplePaths {
  '/bins': {
    get: {
      parameters: { query?: { page?: number; zone?: readonly string[] }; path?: never };
      requestBody?: never;
      responses: {
        200: JsonBody<{ data: readonly Bin[]; meta: { pagination: Pagination } }>;
      };
    };
    post: {
      parameters: { query?: never; path?: never };
      requestBody: JsonBody<{ code: string }>;
      responses: { 201: JsonBody<{ data: Bin; meta: object }>; 400: JsonBody<{ error: object }> };
    };
  };
  '/bins/{id}': {
    get: {
      parameters: { query?: never; path: { id: string } };
      requestBody?: never;
      responses: { 200: JsonBody<{ data: Bin; meta: object }> };
    };
  };
}

const client = createApiClient<SamplePaths>('/');
let fetchMock: MockInstance<typeof fetch>;

/** The first request, in a form that is easy to check. */
function sentRequest() {
  const [url, init] = fetchMock.mock.calls[0] ?? [];
  return { url, method: init?.method, body: init?.body, headers: new Headers(init?.headers) };
}

async function failureOf(call: Promise<unknown>): Promise<ApiError> {
  const error: unknown = await call.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ApiError)) {
    throw new Error('Expected the call to fail with an ApiError', { cause: error });
  }
  return error;
}

beforeEach(() => {
  fetchMock = vi.spyOn(globalThis, 'fetch');
});

describe('requests', () => {
  it('fills in the path and escapes it', async () => {
    fetchMock.mockResolvedValue(successResponse({ id: 'A/1' }));

    await client.get('/bins/{id}', { path: { id: 'A/1' } });

    expect(sentRequest()).toMatchObject({ url: '/bins/A%2F1', method: 'GET', body: undefined });
  });

  it('writes the query, without undefined values and with lists repeated', async () => {
    fetchMock.mockResolvedValue(successResponse([]));

    await client.get('/bins', { query: { page: undefined, zone: ['A', 'B & C'] } });

    expect(sentRequest().url).toBe('/bins?zone=A&zone=B+%26+C');
  });

  it('sends a body as JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { data: { id: '1' }, meta: { requestId: 'r' } }));

    await client.post('/bins', { body: { code: 'A-01' } });

    const { method, body, headers } = sentRequest();
    expect({ method, body }).toEqual({ method: 'POST', body: '{"code":"A-01"}' });
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('sends a new request ID each time, in a form the API accepts', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(successResponse([])));

    await client.get('/bins');
    await client.get('/bins');

    const ids = fetchMock.mock.calls.map(([, init]) =>
      new Headers(init?.headers).get('x-request-id'),
    );
    expect(new Set(ids).size).toBe(2);
    expect(ids[0]).toMatch(/^[\w.-]{1,100}$/);
  });

  it('puts an absolute base URL in front of the path', async () => {
    fetchMock.mockResolvedValue(successResponse([]));

    await createApiClient<SamplePaths>('https://api.example.com/').get('/bins');

    expect(sentRequest().url).toBe('https://api.example.com/bins');
  });
});

describe('answers', () => {
  it('returns the data without its envelope', async () => {
    fetchMock.mockResolvedValue(successResponse({ id: '1' }));

    const bin = await client.get('/bins/{id}', { path: { id: '1' } });

    expect(bin).toEqual({ id: '1' });
    expectTypeOf(bin).toEqualTypeOf<Bin>();
  });

  it('returns a list together with its pagination', async () => {
    const pagination = { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 };
    fetchMock.mockResolvedValue(paginatedResponse([{ id: '1' }], pagination));

    const bins = await client.get('/bins');

    expect(bins).toEqual({ items: [{ id: '1' }], pagination });
    expectTypeOf(bins.items).toEqualTypeOf<readonly Bin[]>();
  });
});

describe('failures', () => {
  it('keeps every field error, the code and the request ID of an API error', async () => {
    const details = [
      { path: 'code', code: 'isNotEmpty', message: 'code should not be empty' },
      { path: 'items.0.quantity', code: 'isInt', message: 'quantity must be an integer number' },
    ];
    fetchMock.mockResolvedValue(
      errorResponse(400, { code: 'VALIDATION_FAILED', message: 'Some values are bad.', details }),
    );

    const error = await failureOf(client.post('/bins', { body: { code: '' } }));

    expect(error).toMatchObject({
      message: 'Some values are bad.',
      code: 'VALIDATION_FAILED',
      status: 400,
      requestId: 'request-1',
      details,
    });
  });

  it('has an empty list of details when the API names none', async () => {
    fetchMock.mockResolvedValue(errorResponse(404, { code: 'NOT_FOUND', message: 'No such bin.' }));

    const error = await failureOf(client.get('/bins/{id}', { path: { id: '1' } }));

    expect(error.details).toEqual([]);
  });

  it.each([
    ['an HTML page from a proxy', () => new Response('<h1>Bad gateway</h1>', { status: 502 }), 502],
    ['an empty error', () => new Response(null, { status: 500 }), 500],
    ['JSON in another format', () => jsonResponse(500, { statusCode: 500 }), 500],
    ['a success without an envelope', () => jsonResponse(200, { id: '1' }), 200],
  ])('reports %s as an unexpected response', async (_, response, status) => {
    fetchMock.mockResolvedValue(response());

    const error = await failureOf(client.get('/bins'));

    expect(error).toMatchObject({ code: 'UNEXPECTED_RESPONSE', status, details: [] });
  });

  it('says that the server is not available when a proxy answers for it', async () => {
    fetchMock.mockResolvedValue(new Response('<h1>Bad gateway</h1>', { status: 502 }));

    const error = await failureOf(client.get('/bins'));

    expect(error.message).toBe('The server is not available right now. Try again in a moment.');
  });

  it('reports a request without an answer as a network error', async () => {
    const cause = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValue(cause);

    const error = await failureOf(client.get('/bins'));

    expect(error).toMatchObject({ code: 'NETWORK_ERROR', status: undefined, cause });
  });

  it('passes an aborted request on as it is', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation((_, init) => Promise.reject(init?.signal?.reason as Error));
    controller.abort();

    await expect(client.get('/bins', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});

it('rejects wrong routes and options at compile time', () => {
  // Never called: only the compiler reads it.
  const mistakes = () => {
    // @ts-expect-error -- the route does not exist
    void client.get('/nope');
    // @ts-expect-error -- the route does not support the method
    void client.post('/bins/{id}');
    // @ts-expect-error -- the path parameter is missing
    void client.get('/bins/{id}');
    // @ts-expect-error -- the body is missing
    void client.post('/bins');
    // @ts-expect-error -- the body has the wrong type
    void client.post('/bins', { body: { code: 1 } });
    // @ts-expect-error -- the query parameter does not exist
    void client.get('/bins', { query: { nope: 1 } });
  };
  expect(mistakes).toBeTypeOf('function');
});
