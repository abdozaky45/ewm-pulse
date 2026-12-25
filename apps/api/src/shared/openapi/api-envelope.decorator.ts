import { STATUS_CODES } from 'node:http';

import { applyDecorators, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';

import { ErrorBodyDto, PaginatedMetaDto, ResponseMetaDto } from './response.dto';

interface EnvelopeDocs {
  /** Defaults to 200. Use 201 with `created()`. */
  readonly status?: 200 | 201;
  /** Set for a route that returns `ok()` with a whole list, which must be short. */
  readonly list?: boolean;
  /** Set for a route that returns `paginated()`: `data` is then a list, and `meta` has the page. */
  readonly paginated?: boolean;
}

/** Documents a successful response: the given DTO inside the envelope that clients receive. */
export function ApiEnvelope(
  dto: Type,
  { status = 200, list = false, paginated = false }: EnvelopeDocs = {},
): MethodDecorator {
  const item = { $ref: getSchemaPath(dto) };
  const meta = paginated ? PaginatedMetaDto : ResponseMetaDto;

  return applyDecorators(
    ApiExtraModels(dto, meta),
    ApiResponse({
      status,
      description: STATUS_CODES[status] ?? '',
      schema: {
        type: 'object',
        required: ['data', 'meta'],
        properties: {
          data: list || paginated ? { type: 'array', items: item } : item,
          meta: { $ref: getSchemaPath(meta) },
        },
      },
    }),
  );
}

/** Documents the errors a route can answer with. They all share one body. */
export function ApiErrors(...statuses: number[]): MethodDecorator {
  return applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({ status, description: STATUS_CODES[status] ?? '', type: ErrorBodyDto }),
    ),
  );
}
