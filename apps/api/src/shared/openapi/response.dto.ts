import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { ErrorDetail } from '../errors/app-error';
import type { ErrorBody } from '../http/client-error';
import type { Pagination, ResponseMeta } from '../http/envelope';

/**
 * Describes for OpenAPI what the interceptor and filter in `shared/http` send. Each class implements
 * the type it documents, so the compiler reports it when the two drift apart.
 */
export class ResponseMetaDto implements ResponseMeta {
  @ApiProperty({ description: 'Quote this when reporting a problem. Also sent as x-request-id.' })
  requestId!: string;

  @ApiProperty({ format: 'date-time' })
  timestamp!: string;
}

export class PaginationDto implements Pagination {
  @ApiProperty({ type: 'integer', minimum: 1 })
  page!: number;

  @ApiProperty({ type: 'integer', minimum: 1 })
  pageSize!: number;

  @ApiProperty({ type: 'integer', minimum: 0 })
  totalItems!: number;

  @ApiProperty({ type: 'integer', minimum: 0 })
  totalPages!: number;
}

export class PaginatedMetaDto extends ResponseMetaDto {
  @ApiProperty()
  pagination!: PaginationDto;
}

export class ErrorDetailDto implements ErrorDetail {
  @ApiProperty({
    description: 'A field path or the name of a dependency.',
    example: 'items.0.quantity',
  })
  path!: string;

  @ApiProperty({ example: 'isInt' })
  code!: string;

  @ApiProperty({ example: 'quantity must be an integer number' })
  message!: string;
}

export class ErrorDto {
  @ApiProperty({ description: 'Stable and machine-readable.', example: 'VALIDATION_FAILED' })
  code!: string;

  @ApiProperty({ example: 'Some values are not valid.' })
  message!: string;

  @ApiPropertyOptional({ type: [ErrorDetailDto] })
  details?: ErrorDetailDto[];
}

export class ErrorBodyDto implements ErrorBody {
  @ApiProperty()
  error!: ErrorDto;

  @ApiProperty()
  meta!: ResponseMetaDto;
}
