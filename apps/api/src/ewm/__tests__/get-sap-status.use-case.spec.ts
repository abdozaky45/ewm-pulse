import { Logger } from '@nestjs/common';

import { InMemoryEwmAdapter } from '../../../test/support/in-memory-ewm.adapter';
import { Errors } from '../../shared/errors/errors';
import { GetSapStatusUseCase, STATUS_MAX_AGE_MS } from '../application/get-sap-status.use-case';

const DENIED = Errors.unavailable('SAP refused the credentials.', {
  code: 'SAP_ACCESS_DENIED',
  diagnostics: { sapMessage: 'Invalid ApiKey' },
});

let sap: InMemoryEwmAdapter;
let useCase: GetSapStatusUseCase;

beforeEach(() => {
  jest.useFakeTimers();
  sap = new InMemoryEwmAdapter();
  useCase = new GetSapStatusUseCase(sap);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('names the system and how long it took to answer', async () => {
  jest.spyOn(sap, 'checkConnection').mockImplementation(async () => {
    await jest.advanceTimersByTimeAsync(40);
  });

  expect(await useCase.execute()).toEqual({
    adapter: 'in-memory',
    host: 'localhost',
    reachable: true,
    latencyMs: 40,
    problem: null,
    checkedAt: expect.any(String) as string,
  });
});

it('reports an unusable system as a result, without internal details', async () => {
  jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  sap.failure = DENIED;

  const status = await useCase.execute();

  expect(status).toMatchObject({
    reachable: false,
    latencyMs: null,
    problem: 'SAP refused the credentials.',
  });
  expect(JSON.stringify(status)).not.toContain('Invalid ApiKey');
});

it('asks SAP once, however often it is asked itself, until the answer is too old', async () => {
  const check = jest.spyOn(sap, 'checkConnection');

  await Promise.all([useCase.execute(), useCase.execute()]);
  await useCase.execute();
  expect(check).toHaveBeenCalledTimes(1);

  jest.advanceTimersByTime(STATUS_MAX_AGE_MS);
  await useCase.execute();
  expect(check).toHaveBeenCalledTimes(2);
});

it('logs an outage once, and its end', async () => {
  const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  const checkAgain = async () => {
    jest.advanceTimersByTime(STATUS_MAX_AGE_MS);
    await useCase.execute();
  };

  await checkAgain();
  expect(log).not.toHaveBeenCalled();

  sap.failure = DENIED;
  await checkAgain();
  await checkAgain();
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(
    expect.objectContaining({ diagnostics: { sapMessage: 'Invalid ApiKey' } }),
  );

  sap.failure = undefined;
  await checkAgain();
  expect(log).toHaveBeenCalledTimes(1);
});

it('does not hide a mistake in our own code', async () => {
  sap.failure = new TypeError('x is not a function');

  await expect(useCase.execute()).rejects.toThrow(TypeError);
});
