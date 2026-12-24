import { AppError } from '../../shared/errors/app-error';
import { CheckReadinessUseCase, PROBE_TIMEOUT_MS } from '../application/check-readiness.use-case';

const up = { check: () => Promise.resolve() };
const down = { check: () => Promise.reject(new Error('connect ECONNREFUSED 10.0.0.1:5432')) };
const hanging = { check: () => new Promise<void>(() => undefined) };

async function failureOf(execution: Promise<unknown>): Promise<AppError> {
  const error: unknown = await execution.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof AppError)) {
    throw new Error('expected an AppError');
  }
  return error;
}

describe('CheckReadinessUseCase', () => {
  it('succeeds when every dependency answers', async () => {
    await expect(new CheckReadinessUseCase(up, up).execute()).resolves.toEqual({
      database: 'up',
      redis: 'up',
    });
  });

  it('names every dependency that is down, and keeps the reason out of what clients see', async () => {
    const error = await failureOf(new CheckReadinessUseCase(down, down).execute());

    expect(error.kind).toBe('unavailable');
    expect(error.details?.map(({ path }) => path)).toEqual(['database', 'redis']);
    expect(JSON.stringify([error.message, error.details])).not.toContain('10.0.0.1');
    expect(error.diagnostics).toEqual({
      database: 'connect ECONNREFUSED 10.0.0.1:5432',
      redis: 'connect ECONNREFUSED 10.0.0.1:5432',
    });
  });

  it('gives up on a dependency that never answers', async () => {
    jest.useFakeTimers();
    const failure = failureOf(new CheckReadinessUseCase(up, hanging).execute());

    await jest.advanceTimersByTimeAsync(PROBE_TIMEOUT_MS);
    jest.useRealTimers();

    expect((await failure).details?.map(({ path }) => path)).toEqual(['redis']);
  });
});
