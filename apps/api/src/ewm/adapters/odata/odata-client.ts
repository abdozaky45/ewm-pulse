import { setTimeout as wait } from 'node:timers/promises';

import { Logger } from '@nestjs/common';
import { z } from 'zod';

import { type ODataQuery, toQueryString } from './odata-query';
import { RequestLimit } from './request-limit';
import {
  failureFromException,
  failureFromResponse,
  invalidResponse,
  parseJson,
  type SapFailure,
} from './sap-failure';

export interface ODataClientOptions {
  readonly baseUrl: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Records per request. SAP may split the answer into smaller parts. */
  readonly pageSize?: number;
  readonly timeoutMs?: number;
  /** How often to try at most, including the first time. */
  readonly maxAttempts?: number;
  /** Requests at the same time. SAP's sandbox refuses more than three. */
  readonly maxConcurrentRequests?: number;
  /** Waits between two attempts. Tests replace it. */
  readonly sleep?: (ms: number) => Promise<unknown>;
}

const FIRST_DELAY_MS = 500;
/** When SAP asks for more patience than this, it is better to fail and to come back another time. */
const LONGEST_DELAY_MS = 30_000;

const collection = z.object({
  value: z.array(z.unknown()),
  '@odata.nextLink': z.string().optional(),
});

type Attempt = { readonly body: z.infer<typeof collection> } | { readonly failure: SapFailure };

/** Reads collections from OData V4 services. Knows nothing about warehouses. */
export class ODataClient {
  private readonly logger = new Logger(ODataClient.name);
  private readonly options: Required<ODataClientOptions>;
  private readonly limit: RequestLimit;

  constructor(options: ODataClientOptions) {
    this.options = {
      headers: {},
      pageSize: 1_000,
      timeoutMs: 30_000,
      maxAttempts: 4,
      maxConcurrentRequests: 2,
      sleep: (ms) => wait(ms),
      ...options,
      baseUrl: options.baseUrl.replace(/\/+$/, ''),
    };
    this.limit = new RequestLimit(this.options.maxConcurrentRequests);
  }

  /**
   * Every record that matches, page by page. The query needs an `orderBy` that is unique: without one,
   * SAP could return a record twice and leave out another.
   *
   * Only an empty answer ends the list. A short one doesn't: SAP may send fewer records than we ask for,
   * and we can't be sure that it always adds a link to the rest.
   *
   * @param resource the path of an entity set, below the base URL.
   */
  async *pages<T>(
    resource: string,
    query: ODataQuery & Required<Pick<ODataQuery, 'orderBy'>>,
    schema: z.ZodType<T>,
  ): AsyncGenerator<readonly T[], void, undefined> {
    // With the key, so that two different records never look the same.
    const select = query.select && [...new Set([...query.orderBy, ...query.select])];
    let firstRecord: string | undefined;
    let skip = 0;

    for (;;) {
      const page = { ...query, ...(select && { select }), top: this.options.pageSize };
      let search: string | undefined = toQueryString(skip > 0 ? { ...page, skip } : page);
      let received = 0;

      while (search !== undefined) {
        const body = await this.getWithRetries(resource, search);
        const records = readRecords(body.value, schema, resource);
        if (records.length > 0) {
          const first = JSON.stringify(body.value[0]);
          if (received === 0 && first === firstRecord) {
            throw invalidResponse({ resource, reason: 'The list starts again from the top' }).error;
          }
          firstRecord ??= first;
          received += records.length;
          yield records;
        }
        search = nextSearch(body['@odata.nextLink'], search, resource);
      }

      if (received === 0) {
        return;
      }
      skip += received;
    }
  }

  /**
   * One request, without a second try. Rejects with the reason when it fails.
   *
   * @returns how many milliseconds it took. Waiting for other requests doesn't count, nor towards the timeout.
   */
  async check(resource: string, query: ODataQuery, timeoutMs: number): Promise<number> {
    return this.limit.run(async () => {
      const start = performance.now();
      const attempt = await this.get(resource, toQueryString(query), timeoutMs);
      if ('failure' in attempt) {
        throw attempt.failure.error;
      }
      return performance.now() - start;
    }, true);
  }

  private async getWithRetries(
    resource: string,
    search: string,
  ): Promise<z.infer<typeof collection>> {
    const { maxAttempts, timeoutMs, sleep } = this.options;

    for (let attempt = 1; ; attempt += 1) {
      const result = await this.limit.run(() => this.get(resource, search, timeoutMs));
      if ('body' in result) {
        return result.body;
      }
      const { error, isTemporary, retryAfterMs = 0 } = result.failure;
      const delay = Math.max(retryAfterMs, backoff(attempt));
      if (!isTemporary || attempt >= maxAttempts || delay > LONGEST_DELAY_MS) {
        throw error;
      }
      this.logger.warn(
        `${error.code} for ${resource}, attempt ${String(attempt)} of ${String(maxAttempts)}`,
      );
      await sleep(delay);
    }
  }

  private async get(resource: string, search: string, timeoutMs: number): Promise<Attempt> {
    const { baseUrl, headers } = this.options;
    // Without the query, because logs must not contain it.
    const diagnostics = { resource };

    let response: Response;
    let text: string;
    try {
      response = await fetch(`${baseUrl}/${resource}?${search}`, {
        headers: { Accept: 'application/json', ...headers },
        signal: AbortSignal.timeout(timeoutMs),
        // Following one could take the credentials to another server.
        redirect: 'manual',
      });
      text = await response.text();
    } catch (cause) {
      return { failure: failureFromException(cause, diagnostics) };
    }

    if (!response.ok) {
      return { failure: failureFromResponse(response, text, diagnostics) };
    }
    const body = collection.safeParse(parseJson(text));
    return body.success
      ? { body: body.data }
      : { failure: invalidResponse({ ...diagnostics, reason: 'Not a collection' }) };
  }
}

function readRecords<T>(values: readonly unknown[], schema: z.ZodType<T>, resource: string): T[] {
  const result = z.array(schema).safeParse(values);
  if (!result.success) {
    // Names the fields, but not their values.
    const problems = result.error.issues
      .slice(0, 5)
      .map(({ path, code }) => `${path.join('.')}: ${code}`);
    throw invalidResponse({ resource, problems }).error;
  }
  return result.data;
}

/**
 * Takes only the query from the link. Its address may be relative, or may name a host that is not the
 * one we talk to, as behind a proxy, and the credentials must not go anywhere else.
 */
function nextSearch(
  link: string | undefined,
  current: string,
  resource: string,
): string | undefined {
  if (link === undefined) {
    return undefined;
  }
  const [, next = ''] = link.split('?', 2);
  if (next === '' || next === current) {
    throw invalidResponse({ resource, reason: 'The link to the next page leads nowhere' }).error;
  }
  return next;
}

/** Doubles with every attempt. The random part keeps several clients from returning all at once. */
function backoff(attempt: number): number {
  return FIRST_DELAY_MS * 2 ** (attempt - 1) * (0.5 + Math.random() / 2);
}
