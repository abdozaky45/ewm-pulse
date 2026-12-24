/** What went wrong, in terms the business understands. The HTTP layer picks the status code. */
export type ErrorKind =
  'validation' | 'unauthorized' | 'forbidden' | 'notFound' | 'conflict' | 'unavailable';

/** One specific problem. An error can carry several, such as one per invalid field. */
export interface ErrorDetail {
  /** What the detail is about: a field path such as `items.0.quantity`, or a dependency's name. */
  readonly path: string;
  /** Stable and machine-readable, such as `isInt`. */
  readonly code: string;
  readonly message: string;
}

export interface AppErrorOptions {
  /** Sent to the client. Replaces the kind's default code, for example `WAREHOUSE_NOT_FOUND`. */
  readonly code?: string;
  /** Sent to the client. */
  readonly details?: readonly ErrorDetail[];
  /** Logged, never sent to the client: IDs, table names, upstream responses. */
  readonly diagnostics?: Readonly<Record<string, unknown>>;
  /** Logged, never sent to the client. */
  readonly cause?: unknown;
}

/** An expected failure. Create it through `Errors`. Its message is sent to the client. */
export class AppError extends Error {
  readonly code: string;
  readonly details: readonly ErrorDetail[] | undefined;
  readonly diagnostics: Readonly<Record<string, unknown>> | undefined;

  constructor(
    readonly kind: ErrorKind,
    message: string,
    options: AppErrorOptions & { readonly code: string },
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'AppError';
    this.code = options.code;
    this.details = options.details;
    this.diagnostics = options.diagnostics;
  }
}
