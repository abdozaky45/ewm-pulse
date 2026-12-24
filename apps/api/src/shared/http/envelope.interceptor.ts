import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { map, type Observable } from 'rxjs';

import { createMeta, Envelope, type SuccessBody } from './envelope';

/** Applies the envelope's status and writes its body. Anything else, such as a file, passes through. */
@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    const http = context.switchToHttp();

    return next.handle().pipe(
      map((result) => {
        if (!(result instanceof Envelope)) {
          return result;
        }

        http.getResponse<FastifyReply>().status(result.status);
        const body: SuccessBody<unknown> = {
          data: result.data,
          meta: {
            ...createMeta(http.getRequest<FastifyRequest>().id),
            ...(result.pagination && { pagination: result.pagination }),
          },
        };
        return body;
      }),
    );
  }
}
