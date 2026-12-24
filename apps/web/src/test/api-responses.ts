import type { Schemas } from '@ewm-pulse/contracts';

const meta = { requestId: 'request-1', timestamp: '2026-01-01T00:00:00.000Z' };

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-request-id': meta.requestId },
  });
}

/** What the API sends when all is well. */
export function successResponse(data: unknown): Response {
  return jsonResponse(200, { data, meta });
}

export function paginatedResponse(data: unknown[], pagination: Schemas['PaginationDto']): Response {
  return jsonResponse(200, { data, meta: { ...meta, pagination } });
}

export function errorResponse(status: number, error: Schemas['ErrorDto']): Response {
  return jsonResponse(status, { error, meta });
}
