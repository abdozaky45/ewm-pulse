import { Logger, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';

import { Errors } from '../../errors/errors';
import type { ErrorBody } from '../client-error';
import { GlobalExceptionFilter } from '../exception.filter';

function handle(exception: unknown) {
  const send = jest.fn<undefined, [ErrorBody]>();
  const status = jest.fn(() => ({ send }));

  new GlobalExceptionFilter().catch(
    exception,
    new ExecutionContextHost([{ id: 'request-1' }, { status }]),
  );

  return { status, body: send.mock.calls[0]?.[0] };
}

describe('GlobalExceptionFilter', () => {
  const logError = jest.spyOn(Logger.prototype, 'error').mockReturnValue(undefined);
  jest.spyOn(Logger.prototype, 'debug').mockReturnValue(undefined);

  it('sends the code, message and details of an expected error', () => {
    const details = [{ path: 'name', code: 'isNotEmpty', message: 'name should not be empty' }];
    const { status, body } = handle(Errors.validation('Check the form.', { details }));

    expect(status).toHaveBeenCalledWith(400);
    expect(body?.error).toEqual({ code: 'VALIDATION_FAILED', message: 'Check the form.', details });
    expect(body?.meta.requestId).toBe('request-1');
    expect(new Date(body?.meta.timestamp ?? '').getTime()).not.toBeNaN();
  });

  it.each([
    [Errors.unauthorized(), 401, 'UNAUTHORIZED'],
    [Errors.forbidden(), 403, 'FORBIDDEN'],
    [Errors.notFound(), 404, 'NOT_FOUND'],
    [Errors.conflict('Taken.', { code: 'NAME_TAKEN' }), 409, 'NAME_TAKEN'],
    [Errors.unavailable(), 503, 'UNAVAILABLE'],
  ])('maps %s to %i %s', (error, expectedStatus, code) => {
    const { status, body } = handle(error);

    expect(status).toHaveBeenCalledWith(expectedStatus);
    expect(body?.error.code).toBe(code);
  });

  it('logs diagnostics and the cause without sending them', () => {
    const cause = new Error('relation "secret_table" does not exist');
    const diagnostics = { table: 'secret_table' };
    const { body } = handle(Errors.unavailable('Try later.', { diagnostics, cause }));

    expect(JSON.stringify(body)).not.toContain('secret_table');
    expect(logError).toHaveBeenCalledWith(
      expect.objectContaining({ diagnostics, err: expect.objectContaining({ cause }) as unknown }),
    );
  });

  it('hides everything about an unexpected error', () => {
    const { status, body } = handle(new Error('password is hunter2'));

    expect(status).toHaveBeenCalledWith(500);
    expect(body?.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side.',
    });
  });

  it.each([{ statusCode: 401 }, { statusCode: 401, code: 'UPSTREAM_AUTH' }, { status: 404 }])(
    'does not trust a status set by a library: %j',
    (properties) => {
      const { status, body } = handle(Object.assign(new Error('hunter2'), properties));

      expect(status).toHaveBeenCalledWith(500);
      expect(JSON.stringify(body)).not.toContain('hunter2');
    },
  );

  it('keeps the status of client errors raised by the framework', () => {
    const { status, body } = handle(new PayloadTooLargeException('Too big'));

    expect(status).toHaveBeenCalledWith(413);
    expect(body?.error).toEqual({ code: 'PAYLOAD_TOO_LARGE', message: 'Too big' });
  });

  it('does not repeat the requested URL in a 404', () => {
    const { body } = handle(new NotFoundException('Cannot GET /x?token=hunter2'));

    expect(JSON.stringify(body)).not.toContain('hunter2');
  });
});
