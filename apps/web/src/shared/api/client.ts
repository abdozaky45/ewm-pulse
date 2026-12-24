import type { paths } from '@ewm-pulse/contracts';

import { ApiError, NETWORK_ERROR, UNEXPECTED_RESPONSE } from './api-error';
import { parseErrorBody, parseSuccessBody } from './envelope';
import type {
  Method,
  OperationOf,
  OptionsArgument,
  PathsWith,
  RequestOptions,
  ResultOf,
} from './request-types';

const REQUEST_ID_HEADER = 'x-request-id';

type ApiClient<Paths> = {
  readonly [M in Method]: <P extends PathsWith<Paths, M>>(
    path: P,
    ...options: OptionsArgument<RequestOptions<OperationOf<Paths, P, M>>>
  ) => Promise<ResultOf<OperationOf<Paths, P, M>>>;
};

type Scalar = string | number | boolean;

interface UntypedOptions {
  readonly path?: Readonly<Record<string, Scalar>>;
  readonly query?: Readonly<Record<string, Scalar | readonly Scalar[] | null | undefined>>;
  readonly body?: unknown;
  readonly signal?: AbortSignal;
}

/**
 * Creates a client whose routes, parameters and results are typed by `Paths`. A call resolves to
 * what is inside the envelope and rejects with an `ApiError`. Showing the error is the caller's job.
 */
export function createApiClient<Paths>(baseUrl: string): ApiClient<Paths> {
  const send =
    (method: Method) =>
    async (path: string, options: UntypedOptions = {}): Promise<unknown> => {
      const url =
        baseUrl.replace(/\/$/, '') + fillPath(path, options.path) + toQuery(options.query);
      const hasBody = options.body !== undefined;

      const { response, text } = await receive(url, {
        method: method.toUpperCase(),
        headers: {
          accept: 'application/json',
          [REQUEST_ID_HEADER]: createRequestId(),
          ...(hasBody && { 'content-type': 'application/json' }),
        },
        ...(hasBody && { body: JSON.stringify(options.body) }),
        ...(options.signal && { signal: options.signal }),
      });
      return unwrap(response, parseJson(text));
    };

  // The one place where the types are asserted: they describe what the untyped code above does.
  return {
    get: send('get'),
    post: send('post'),
    put: send('put'),
    patch: send('patch'),
    delete: send('delete'),
  } as unknown as ApiClient<Paths>;
}

export const api = createApiClient<paths>(import.meta.env.VITE_API_URL);

/** Sends the request and reads the whole body, because the connection can still fail in between. */
async function receive(
  url: string,
  init: RequestInit,
): Promise<{ response: Response; text: string }> {
  try {
    const response = await fetch(url, init);
    return { response, text: await response.text() };
  } catch (cause) {
    if (init.signal?.aborted) {
      throw cause; // Not a failure: the caller no longer wants the answer.
    }
    throw new ApiError('The server cannot be reached. Check your connection.', {
      code: NETWORK_ERROR,
      cause,
    });
  }
}

function unwrap(response: Response, body: unknown): unknown {
  if (response.ok) {
    const success = parseSuccessBody(body);
    if (success) {
      const { data, meta } = success;
      return meta.pagination === undefined ? data : { items: data, pagination: meta.pagination };
    }
  }

  const failure = response.ok ? undefined : parseErrorBody(body);
  if (failure) {
    const { message, ...error } = failure.error;
    throw new ApiError(message, {
      ...error,
      status: response.status,
      requestId: failure.meta.requestId,
    });
  }

  const requestId = response.headers.get(REQUEST_ID_HEADER);
  // A server error without an envelope comes from a proxy whose API is down.
  const message =
    response.status >= 500
      ? 'The server is not available right now. Try again in a moment.'
      : 'The server sent an answer that the app does not understand.';
  throw new ApiError(message, {
    code: UNEXPECTED_RESPONSE,
    status: response.status,
    ...(requestId && { requestId }),
  });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function fillPath(path: string, values: UntypedOptions['path'] = {}): string {
  return path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(String(values[name])));
}

/** Leaves out what is undefined and repeats the name for a list: `?bin=A&bin=B`. */
function toQuery(values: UntypedOptions['query'] = {}): string {
  const entries = Object.entries(values).flatMap(([name, value]) =>
    [value]
      .flat()
      .filter((item) => item !== undefined && item !== null)
      .map((item) => [name, String(item)]),
  );
  return entries.length > 0 ? `?${new URLSearchParams(entries).toString()}` : '';
}

/** Not `crypto.randomUUID()`, which browsers offer only on HTTPS and localhost. */
function createRequestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
