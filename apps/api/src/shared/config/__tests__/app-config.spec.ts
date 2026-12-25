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

    expect(config.http).toEqual({ host: 'localhost', port: 3100 });
    expect(config.logLevel).toBe('info');
    expect(config.isProduction).toBe(false);
  });

  it('treats an empty value as not set', () => {
    expect(AppConfig.fromEnv({ ...VALID, API_PORT: '' }).http.port).toBe(3100);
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

  describe('the time zone', () => {
    it('is UTC unless another one is set', () => {
      expect(AppConfig.fromEnv(VALID).timeZone).toBe('UTC');
      expect(AppConfig.fromEnv({ ...VALID, TIME_ZONE: 'africa/cairo' }).timeZone).toBe(
        'Africa/Cairo',
      );
    });

    it('has to exist', () => {
      expect(problemsOf({ ...VALID, TIME_ZONE: 'Berlin' }).problems).toEqual([
        { variable: 'TIME_ZONE', problem: 'must be a time zone such as Europe/Berlin' },
      ]);
    });
  });

  describe('the sync', () => {
    const MINUTE = 60_000;

    it('reads tasks and orders most often', () => {
      const { everyMs, overlapMs } = AppConfig.fromEnv(VALID).sync;

      expect(everyMs).toMatchObject({ warehouseTasks: 2 * MINUTE, physicalStock: 30 * MINUTE });
      expect(overlapMs).toBe(5 * MINUTE);
    });

    it('reads orders, tasks and deliveries in full on Sundays at two, or when you like', () => {
      expect(AppConfig.fromEnv(VALID).sync.fullSyncSchedule).toEqual({
        weekdays: ['sunday'],
        hour: 2,
        timeZone: 'UTC',
      });

      const env = {
        ...VALID,
        TIME_ZONE: 'Asia/Tokyo',
        SYNC_FULL_WEEKDAYS: 'Monday, thursday',
        SYNC_FULL_HOUR: '0',
      };
      expect(AppConfig.fromEnv(env).sync.fullSyncSchedule).toEqual({
        weekdays: ['monday', 'thursday'],
        hour: 0,
        timeZone: 'Asia/Tokyo',
      });
    });

    it.each([
      ['on by default', {}, true],
      ['off in production', { NODE_ENV: 'production' }, false],
      [
        'on where it is asked for',
        { NODE_ENV: 'production', SYNC_MANUAL_TRIGGER_ENABLED: 'true' },
        true,
      ],
      ['off where it is not wanted', { SYNC_MANUAL_TRIGGER_ENABLED: 'false' }, false],
      [
        'off when nothing is synced',
        { SYNC_ENABLED: 'false', SYNC_MANUAL_TRIGGER_ENABLED: 'true' },
        false,
      ],
    ])('can be started by hand: %s', (_, env, expected) => {
      expect(AppConfig.fromEnv({ ...VALID, ...env }).sync.isManualTriggerEnabled).toBe(expected);
    });

    it.each([
      ['SYNC_ENABLED', 'no'],
      ['SYNC_WAREHOUSE_TASKS_EVERY_MINUTES', '0'],
      ['SYNC_OVERLAP_MINUTES', '-1'],
      ['SYNC_STOCK_RETENTION_DAYS', '1.5'],
      ['SYNC_FULL_WEEKDAYS', 'sunday,someday'],
      ['SYNC_FULL_WEEKDAYS', ','],
      ['SYNC_FULL_HOUR', '24'],
      ['SYNC_STOCK_DAILY_RETENTION_DAYS', '0'],
    ])('rejects a wrong %s', (variable, value) => {
      const { problems } = problemsOf({ ...VALID, [variable]: value });

      expect(problems.map((problem) => problem.variable)).toEqual([variable]);
    });
  });

  describe('SAP', () => {
    it('reads the local mock by default', () => {
      expect(AppConfig.fromEnv(VALID).sap).toEqual({
        adapter: 'mock',
        baseUrl: 'http://localhost:3110',
      });
    });

    it('needs nothing but a key for the sandbox', () => {
      const env = { ...VALID, SAP_ADAPTER: 'sandbox', SAP_SANDBOX_API_KEY: 'test-key' };

      expect(AppConfig.fromEnv(env).sap).toEqual({
        adapter: 'sandbox',
        baseUrl: 'https://sandbox.api.sap.com/s4hanacloud',
        apiKey: 'test-key',
      });
    });

    it('takes another address', () => {
      const env = { ...VALID, SAP_BASE_URL: 'http://localhost:9999' };

      expect(AppConfig.fromEnv(env).sap.baseUrl).toBe('http://localhost:9999');
    });

    it.each([
      ['an unknown adapter', { SAP_ADAPTER: 'other' }, 'SAP_ADAPTER'],
      ['the sandbox without a key', { SAP_ADAPTER: 'sandbox' }, 'SAP_SANDBOX_API_KEY'],
      [
        'a key that would be sent unencrypted',
        {
          SAP_ADAPTER: 'sandbox',
          SAP_SANDBOX_API_KEY: 'test-key',
          SAP_BASE_URL: 'http://localhost:3110',
        },
        'SAP_BASE_URL',
      ],
      ['an address that is not one', { SAP_BASE_URL: 'localhost' }, 'SAP_BASE_URL'],
      ['a password in the address', { SAP_BASE_URL: 'https://me:hunter2@sap' }, 'SAP_BASE_URL'],
    ])('rejects %s', (_, env, variable) => {
      const error = problemsOf({ ...VALID, ...env });

      expect(error.problems.map((problem) => problem.variable)).toEqual([variable]);
      expect(error.message).not.toMatch(/test-key|hunter2/);
    });
  });
});
