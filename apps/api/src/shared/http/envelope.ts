import { HttpStatus } from '@nestjs/common';

export interface Pagination {
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
}

export interface ResponseMeta {
  readonly requestId: string;
  readonly timestamp: string;
}

export interface SuccessBody<T> {
  readonly data: T;
  readonly meta: ResponseMeta & { readonly pagination?: Pagination };
}

/** What a controller returns. `EnvelopeInterceptor` turns it into a `SuccessBody`. */
export class Envelope<T> {
  constructor(
    readonly status: HttpStatus,
    readonly data: T,
    readonly pagination?: Pagination,
  ) {}
}

export function ok<T>(data: T): Envelope<T> {
  return new Envelope(HttpStatus.OK, data);
}

export function created<T>(data: T): Envelope<T> {
  return new Envelope(HttpStatus.CREATED, data);
}

export function paginated<T>(
  items: readonly T[],
  { page, pageSize, totalItems }: Omit<Pagination, 'totalPages'>,
): Envelope<readonly T[]> {
  const totalPages = Math.ceil(totalItems / pageSize);
  return new Envelope(HttpStatus.OK, items, { page, pageSize, totalItems, totalPages });
}

/** Success and error bodies share this, so every response can be traced to its log lines. */
export function createMeta(requestId: string): ResponseMeta {
  return { requestId, timestamp: new Date().toISOString() };
}
