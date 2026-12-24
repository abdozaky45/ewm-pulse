import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

const DOCS_PATH = 'docs';

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const info = new DocumentBuilder()
    .setTitle('ewm-pulse API')
    .setDescription('Warehouse operations data and KPIs. Not affiliated with SAP SE.')
    .setVersion('0.0.0')
    .build();

  return SwaggerModule.createDocument(app, info);
}

/** Serves Swagger UI at `/docs` and the document itself at `/docs-json`. */
export function serveApiDocs(app: INestApplication): void {
  SwaggerModule.setup(DOCS_PATH, app, () => createOpenApiDocument(app));
}
