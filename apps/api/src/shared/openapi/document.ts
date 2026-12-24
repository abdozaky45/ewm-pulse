import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

import { ErrorBodyDto, PaginatedMetaDto } from './response.dto';

const DOCS_PATH = 'docs';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const info = new DocumentBuilder()
    .setTitle('ewm-pulse API')
    .setDescription('Warehouse operations data and KPIs. Not affiliated with SAP SE.')
    .setVersion('0.0.0')
    .build();

  // Clients need these shapes even before a route documents them.
  return SwaggerModule.createDocument(app, info, {
    extraModels: [ErrorBodyDto, PaginatedMetaDto],
  });
}

/** Serves Swagger UI at `/docs` and the document itself at `/docs-json`. */
export function serveApiDocs(app: INestApplication): void {
  SwaggerModule.setup(DOCS_PATH, app, () => createOpenApiDocument(app));
}
