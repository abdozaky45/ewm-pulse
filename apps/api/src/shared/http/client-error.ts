import { STATUS_CODES } from 'node:http';

import { HttpException, HttpStatus } from '@nestjs/common';

import { AppError, type ErrorDetail, type ErrorKind } from '../errors/app-error';
import type { ResponseMeta } from './envelope';

/** Everything a client may learn about a failure. */
export interface ClientError {
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly details?: readonly ErrorDetail[];
}

export interface ErrorBody {
  readonly error: Omit<ClientError, 'status'>;
  readonly meta: ResponseMeta;
}

const STATUS_BY_KIND: Readonly<Record<ErrorKind, HttpStatus>> = {
  validation: HttpStatus.BAD_REQUEST,
  unauthorized: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  notFound: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  unavailable: HttpStatus.SERVICE_UNAVAILABLE,
};

const INTERNAL_ERROR: ClientError = {
  status: HttpStatus.INTERNAL_SERVER_ERROR,
  code: 'INTERNAL_ERROR',
  message: 'Something went wrong on our side.',
};

/** Decides what the client sees. Anything not recognised as expected becomes a plain 500. */
export function toClientError(exception: unknown): ClientError {
  if (exception instanceof AppError) {
    return {
      status: STATUS_BY_KIND[exception.kind],
      code: exception.code,
      message: exception.message,
      ...(exception.details && { details: exception.details }),
    };
  }

  const status = frameworkStatus(exception);
  if (status === undefined || status < 400 || status >= 500) {
    return INTERNAL_ERROR;
  }
  return {
    status,
    code: (STATUS_CODES[status] ?? 'Request rejected').toUpperCase().replace(/\W+/g, '_'),
    // Nest's own 404 message repeats the requested URL, including its query string.
    message:
      exception instanceof Error && status !== 404 ? exception.message : 'There is nothing here.',
  };
}

/** Nest throws `HttpException`; Fastify's errors, such as malformed JSON, have a `statusCode`. */
function frameworkStatus(exception: unknown): number | undefined {
  if (exception instanceof HttpException) {
    return exception.getStatus();
  }
  if (exception instanceof Error && 'statusCode' in exception) {
    return typeof exception.statusCode === 'number' ? exception.statusCode : undefined;
  }
  return undefined;
}
