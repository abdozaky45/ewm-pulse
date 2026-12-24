import { Body, Controller, Get, Module, Param, Post } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { IsInt, IsString } from 'class-validator';

import { created, type Envelope, ok } from '../src/shared/http/envelope';
import { createOpenApiDocument } from '../src/shared/openapi/document';
import { SharedModule } from '../src/shared/shared.module';
import { startTestApp, TEST_CONFIG } from './support/test-app';

class CreateThingDto {
  @IsString()
  name!: string;

  @IsInt()
  size!: number;
}

@Controller('things')
class ThingController {
  @Get('broken')
  broken(): never {
    throw new Error('hunter2');
  }

  @Get(':id')
  find(@Param('id') id: string): Envelope<{ id: string }> {
    return ok({ id });
  }

  @Post()
  create(@Body() body: CreateThingDto): Envelope<CreateThingDto> {
    return created(body);
  }
}

@Module({ controllers: [ThingController] })
class TestModule {}

/** Checks that everything in `shared/http` is wired to every route, using a throwaway controller. */
describe('HTTP behaviour shared by every route', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await startTestApp({
      module: TestModule,
      imports: [SharedModule.register(TEST_CONFIG)],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers 201 with the envelope for a created resource', async () => {
    const payload = { name: 'A', size: 1 };
    const response = await app.inject({ method: 'POST', url: '/api/v1/things', payload });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ data: payload });
  });

  it('answers 400 with every invalid field', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/things',
      payload: { size: 'x' },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: {
        code: 'VALIDATION_FAILED',
        details: [
          { path: 'name', code: 'isString' },
          { path: 'size', code: 'isInt' },
        ],
      },
    });
  });

  it('answers 400, never 500, for an ID that is not a UUID', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/things/42' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: { details: [{ path: 'id' }] } });
  });

  it('serves business routes only under the API prefix', async () => {
    const id = '01a2a931-ce03-7628-8b89-39d1b533238a';

    expect((await app.inject({ method: 'GET', url: `/api/v1/things/${id}` })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: `/things/${id}` })).statusCode).toBe(404);
    expect(Object.keys(createOpenApiDocument(app).paths)).toContain('/api/v1/things/{id}');
  });

  it('hides the cause of an unexpected error', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/things/broken' });

    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain('hunter2');
  });

  it.each([
    ['an unknown route', { method: 'GET', url: '/nowhere?q=hunter2' }, 404, 'NOT_FOUND'],
    ['a malformed URL', { method: 'GET', url: '/api/v1/things/%zz?q=hunter2' }, 400, 'BAD_REQUEST'],
    [
      'malformed JSON',
      {
        method: 'POST',
        url: '/api/v1/things',
        headers: { 'content-type': 'application/json' },
        payload: '{"name":',
      },
      400,
      'BAD_REQUEST',
    ],
    [
      'an unsupported content type',
      {
        method: 'POST',
        url: '/api/v1/things',
        headers: { 'content-type': 'text/csv' },
        payload: 'a,b',
      },
      415,
      'UNSUPPORTED_MEDIA_TYPE',
    ],
  ] as const)('uses the error envelope for %s', async (_case, request, status, code) => {
    const response = await app.inject(request);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toMatchObject({
      error: { code },
      meta: { requestId: response.headers['x-request-id'] },
    });
    expect(response.body).not.toContain('hunter2');
  });

  describe('request ID', () => {
    const send = (requestId: string) =>
      app.inject({ method: 'GET', url: '/nowhere', headers: { 'x-request-id': requestId } });

    it('keeps the one it was sent', async () => {
      expect((await send('trace-1')).headers['x-request-id']).toBe('trace-1');
    });

    it.each(['has spaces', '{"a":1}', 'x'.repeat(101)])(
      'replaces an unsafe one: %s',
      async (id) => {
        expect((await send(id)).headers['x-request-id']).toMatch(/^[\da-f-]{36}$/);
      },
    );
  });
});
