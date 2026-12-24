import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { Writable } from 'node:stream';

import { pinoHttp } from 'pino-http';

import { createLoggerOptions } from '../logger-options';

function setUp() {
  const lines: string[] = [];
  const output = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(chunk.toString());
      done();
    },
  });
  const middleware = pinoHttp(createLoggerOptions({ logLevel: 'info' }), output);
  return { lines, middleware };
}

describe('createLoggerOptions', () => {
  it('redacts secrets at the top level and inside objects', () => {
    const { lines, middleware } = setUp();

    middleware.logger.info({
      password: 'hunter2',
      user: { apiKey: 'hunter2' },
      request: { headers: { authorization: 'hunter2', 'set-cookie': 'hunter2' } },
    });

    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('[redacted]');
    expect(lines[0]).not.toContain('hunter2');
  });

  it('logs a request by path, without its query string, headers or an invented error', () => {
    const { lines, middleware } = setUp();
    const request = new IncomingMessage(new Socket());
    request.method = 'GET';
    request.url = '/warehouses?token=hunter2';
    request.headers.authorization = 'Bearer hunter2';
    request.id = 'request-1';
    const response = new ServerResponse(request);

    middleware(request, response);
    response.writeHead(500);
    response.emit('finish');

    const entry = JSON.parse(lines[0] ?? '{}') as Record<string, unknown>;
    expect(entry).toMatchObject({
      requestId: 'request-1',
      req: { method: 'GET', path: '/warehouses' },
      res: { statusCode: 500 },
    });
    expect(entry).not.toHaveProperty('err');
    expect(lines.join('')).not.toContain('hunter2');
  });
});
