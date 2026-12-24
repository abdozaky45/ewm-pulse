import { z } from 'zod';

import type { AppError } from '../../../shared/errors/app-error';
import { Errors } from '../../../shared/errors/errors';

/** Why a request to SAP failed. */
export interface SapFailure {
  readonly error: AppError;
  /** Whether the same request may work a little later. */
  readonly isTemporary: boolean;
  /** How long SAP asks us to wait. */
  readonly retryAfterMs?: number | undefined;
}

type Diagnostics = Readonly<Record<string, unknown>>;

/** SAP services answer in the format of OData. The gateway of the sandbox has its own. */
const errorBody = z.union([
  z
    .object({ error: z.object({ code: z.string(), message: z.string() }) })
    .transform(({ error }) => ({ sapCode: error.code, sapMessage: error.message })),
  z
    .object({
      fault: z.object({
        faultstring: z.string(),
        detail: z.object({ errorcode: z.string() }).optional(),
      }),
    })
    .transform(({ fault }) => ({
      sapCode: fault.detail?.errorcode,
      sapMessage: fault.faultstring,
    })),
]);

/**
 * Translates an answer that is not a success. Every kind becomes `unavailable`: a 401 from SAP means
 * that our credentials are wrong, not those of whoever called us.
 */
export function failureFromResponse(
  response: Response,
  body: string,
  context: Diagnostics,
): SapFailure {
  const { status } = response;
  const parsed = errorBody.safeParse(parseJson(body));
  const diagnostics = { ...context, status, ...(parsed.success && parsed.data) };

  if (status === 401 || status === 403) {
    return permanent('SAP refused the credentials.', 'SAP_ACCESS_DENIED', diagnostics);
  }
  if (status === 404) {
    return permanent('SAP does not offer this service.', 'SAP_SERVICE_NOT_FOUND', diagnostics);
  }
  if (status === 429 || status >= 500) {
    const isBusy = status === 429;
    return {
      error: Errors.unavailable(
        isBusy ? 'SAP is receiving too many requests.' : 'SAP is not available right now.',
        { code: isBusy ? 'SAP_TOO_MANY_REQUESTS' : 'SAP_UNAVAILABLE', diagnostics },
      ),
      isTemporary: true,
      retryAfterMs: parseRetryAfter(response.headers.get('retry-after')),
    };
  }
  if (status >= 400) {
    return permanent('SAP rejected the request.', 'SAP_REQUEST_REJECTED', diagnostics);
  }
  // Usually a redirect to a sign-in page.
  return invalidResponse(diagnostics);
}

/** SAP did not answer at all. */
export function failureFromException(cause: unknown, diagnostics: Diagnostics): SapFailure {
  const isTimeout = z.object({ name: z.literal('TimeoutError') }).safeParse(cause).success;
  const error = isTimeout
    ? Errors.unavailable('SAP did not answer in time.', { code: 'SAP_TIMEOUT', diagnostics, cause })
    : Errors.unavailable('SAP cannot be reached.', { code: 'SAP_UNREACHABLE', diagnostics, cause });
  return { error, isTemporary: true };
}

/** A success without the content that was promised. */
export function invalidResponse(diagnostics: Diagnostics): SapFailure {
  return permanent(
    'SAP sent an answer that could not be understood.',
    'SAP_RESPONSE_INVALID',
    diagnostics,
  );
}

/** `undefined` when it is not JSON, such as the HTML of an error page. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function permanent(message: string, code: string, diagnostics: Diagnostics): SapFailure {
  return { error: Errors.unavailable(message, { code, diagnostics }), isTemporary: false };
}

/** The header has either a number of seconds or a date. */
function parseRetryAfter(header: string | null): number | undefined {
  if (header === null) {
    return undefined;
  }
  const delay = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now();
  return Number.isNaN(delay) ? undefined : Math.max(delay, 0);
}
