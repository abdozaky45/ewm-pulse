import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { AppError, type ErrorDetail } from '../errors/app-error';
import { toClientError } from './client-error';
import { createMeta, type ResponseMeta } from './envelope';

export interface ErrorBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: readonly ErrorDetail[];
  };
  readonly meta: ResponseMeta;
}

/** Every error leaves the API here: a safe summary for the client, the full story for the log. */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const { status, ...error } = toClientError(exception);

    this.log(exception, status, error.code);

    const body: ErrorBody = { error, meta: createMeta(http.getRequest<FastifyRequest>().id) };
    void http.getResponse<FastifyReply>().status(status).send(body);
  }

  private log(exception: unknown, status: number, code: string): void {
    const entry = {
      msg: `Request failed: ${code}`,
      ...(exception instanceof AppError && { diagnostics: exception.diagnostics }),
      err: exception,
    };

    if (status >= 500) {
      this.logger.error(entry);
    } else {
      // The client's mistake. The request's own log line already records the status.
      this.logger.debug(entry);
    }
  }
}
