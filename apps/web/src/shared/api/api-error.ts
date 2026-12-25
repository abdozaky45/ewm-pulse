import type { Schemas } from '@ewm-pulse/contracts';

export type ApiErrorDetail = Schemas['ErrorDetailDto'];

interface ApiErrorOptions {
  /** The API's own code, or one of those that the client adds. */
  readonly code: string;
  /** Missing when no answer arrived. */
  readonly status?: number;
  readonly details?: readonly ApiErrorDetail[];
  readonly requestId?: string;
  readonly cause?: unknown;
}

/** No answer arrived: the API is down, or the network is. */
export const NETWORK_ERROR = 'NETWORK_ERROR';
/** A proxy answered, because the API behind it is down. */
export const SERVER_UNAVAILABLE = 'SERVER_UNAVAILABLE';
/** Something answered, but not in the API's format. */
export const UNEXPECTED_RESPONSE = 'UNEXPECTED_RESPONSE';

/**
 * The only error the API client throws, apart from an aborted request. Its message is in English, for a log. What users
 * read comes from `describeError`.
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number | undefined;
  /** One entry per problem, such as every invalid field. Empty when the API named none. */
  readonly details: readonly ApiErrorDetail[];
  /** Leads to the matching log lines of the API. Missing when no answer arrived. */
  readonly requestId: string | undefined;

  constructor(message: string, options: ApiErrorOptions) {
    super(message, { cause: options.cause });
    this.name = 'ApiError';
    this.code = options.code;
    this.status = options.status;
    this.details = options.details ?? [];
    this.requestId = options.requestId;
  }
}
