import { type CallHandler, StreamableFile } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { lastValueFrom, of } from 'rxjs';

import { created, ok, paginated } from '../envelope';
import { EnvelopeInterceptor } from '../envelope.interceptor';

async function respondWith(result: unknown) {
  const status = jest.fn();
  const context = new ExecutionContextHost([{ id: 'request-1' }, { status }]);
  const next: CallHandler<unknown> = { handle: () => of(result) };

  const body = await lastValueFrom(new EnvelopeInterceptor().intercept(context, next));
  return { body, status };
}

describe('EnvelopeInterceptor', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-01-02T03:04:05.678Z') });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const meta = { requestId: 'request-1', timestamp: '2026-01-02T03:04:05.678Z' };

  it('wraps ok() with status 200 and meta', async () => {
    const { body, status } = await respondWith(ok({ name: 'A' }));

    expect(status).toHaveBeenCalledWith(200);
    expect(body).toEqual({ data: { name: 'A' }, meta });
  });

  it('wraps created() with status 201', async () => {
    const { body, status } = await respondWith(created({ id: '1' }));

    expect(status).toHaveBeenCalledWith(201);
    expect(body).toEqual({ data: { id: '1' }, meta });
  });

  it('adds pagination to meta and works out the number of pages', async () => {
    const { body } = await respondWith(
      paginated(['a', 'b'], { page: 1, pageSize: 2, totalItems: 5 }),
    );

    expect(body).toEqual({
      data: ['a', 'b'],
      meta: { ...meta, pagination: { page: 1, pageSize: 2, totalItems: 5, totalPages: 3 } },
    });
  });

  it('reports zero pages for an empty list', async () => {
    const { body } = await respondWith(paginated([], { page: 1, pageSize: 20, totalItems: 0 }));

    expect(body).toMatchObject({ data: [], meta: { pagination: { totalPages: 0 } } });
  });

  it('leaves anything that is not an envelope alone', async () => {
    const file = new StreamableFile(Buffer.from('csv'));
    const { body, status } = await respondWith(file);

    expect(body).toBe(file);
    expect(status).not.toHaveBeenCalled();
  });
});
