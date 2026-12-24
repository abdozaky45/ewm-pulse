import { AppConfig } from '../app-config';
import { InvalidEnvironmentError } from '../invalid-environment.error';

const VALID = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5433/db',
  REDIS_URL: 'redis://localhost:6379',
};

function problemsOf(env: Record<string, string>): InvalidEnvironmentError {
  try {
    AppConfig.fromEnv(env);
  } catch (error) {
    if (error instanceof InvalidEnvironmentError) {
      return error;
    }
    throw error;
  }
  throw new Error('expected the environment to be rejected');
}

describe('AppConfig.fromEnv', () => {
  it('applies defaults when only the required variables are set', () => {
    const config = AppConfig.fromEnv(VALID);

    expect(config.http).toEqual({ host: 'localhost', port: 3000 });
    expect(config.logLevel).toBe('info');
    expect(config.isProduction).toBe(false);
  });

  it('treats an empty value as not set', () => {
    expect(AppConfig.fromEnv({ ...VALID, API_PORT: '' }).http.port).toBe(3000);
    expect(problemsOf({ ...VALID, REDIS_URL: '' }).problems).toHaveLength(1);
  });

  it('reports every invalid variable at once', () => {
    const error = problemsOf({ API_PORT: 'abc', LOG_LEVEL: 'loud', DATABASE_URL: 'mysql://x/y' });

    expect(error.problems.map(({ variable }) => variable).sort()).toEqual([
      'API_PORT',
      'DATABASE_URL',
      'LOG_LEVEL',
      'REDIS_URL',
    ]);
  });

  it('never includes the rejected value in the message', () => {
    const error = problemsOf({ ...VALID, DATABASE_URL: 'mysql://admin:hunter2@db/prod' });

    expect(error.message).toContain('DATABASE_URL: must be set to a postgresql:// URL');
    expect(error.message).not.toContain('hunter2');
  });
});
