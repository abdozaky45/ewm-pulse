import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { createSapMock } from '@ewm-pulse/sap-mock';

type MockOptions = Pick<NonNullable<Parameters<typeof createSapMock>[0]>, 'size' | 'maxPageSize'>;

/** A page has fewer records than the adapter asks for, so that every long list has links to follow. */
const SMALL: MockOptions = { size: 'small', maxPageSize: 100 };

/** Returns `true` when it answered the request, so that the mock doesn't. */
export type Interceptor = (request: IncomingMessage, response: ServerResponse) => boolean;

export interface TestSapMock {
  readonly baseUrl: string;
  /** The mock's clock. It only moves when a test moves it. */
  now: Date;
  /** Stands between the adapter and the mock, to break something or to look at a request. */
  intercept: Interceptor | undefined;
  /** How long every answer takes. */
  delayMs: number;
  /** The most requests that it had to answer at the same time. */
  peak: number;
  /** Every address that was asked for, without the host. */
  readonly requests: string[];
  close(): Promise<void>;
}

/** Runs the SAP mock on a free port, inside the process of the test. */
export async function startSapMock(now: Date, options = SMALL): Promise<TestSapMock> {
  const mock = createSapMock({ ...options, now: () => running.now });
  await mock.ready();

  let open = 0;
  const answer = (request: IncomingMessage, response: ServerResponse) => {
    if (!running.intercept?.(request, response)) {
      mock.routing(request, response);
    }
  };
  const server = createServer((request, response) => {
    running.requests.push(request.url ?? '');
    open += 1;
    running.peak = Math.max(running.peak, open);
    response.on('close', () => {
      open -= 1;
    });
    if (running.delayMs > 0) {
      setTimeout(answer, running.delayMs, request, response);
    } else {
      answer(request, response);
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  const running: TestSapMock = {
    baseUrl: `http://127.0.0.1:${String(port)}`,
    now,
    intercept: undefined,
    delayMs: 0,
    peak: 0,
    requests: [],
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await mock.close();
    },
  };
  return running;
}
