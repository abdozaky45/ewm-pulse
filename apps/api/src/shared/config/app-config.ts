import { type Env, envSchema } from './env.schema';
import { InvalidEnvironmentError } from './invalid-environment.error';
import { type SapConfig, toSapConfig } from './sap-env';
import { type SyncConfig, toSyncConfig } from './sync-env';

/** The validated configuration. Inject this class wherever a setting is needed. */
export class AppConfig {
  readonly isProduction: boolean;
  readonly http: { readonly host: string; readonly port: number };
  readonly logLevel: Env['LOG_LEVEL'];
  /** Of the warehouses. It says when a day begins and when it is night. */
  readonly timeZone: string;
  readonly databaseUrl: string;
  readonly redisUrl: string;
  readonly sap: SapConfig;
  readonly sync: SyncConfig;
  /** How long an answer is kept at most. With 0, none is kept. */
  readonly kpiCacheSeconds: number;

  constructor(env: Env) {
    this.isProduction = env.NODE_ENV === 'production';
    this.http = { host: env.API_HOST, port: env.API_PORT };
    this.logLevel = env.LOG_LEVEL;
    this.timeZone = env.TIME_ZONE;
    this.databaseUrl = env.DATABASE_URL;
    this.redisUrl = env.REDIS_URL;
    this.sap = toSapConfig(env);
    this.sync = toSyncConfig(env, this);
    this.kpiCacheSeconds = env.KPI_CACHE_SECONDS;
  }

  /** @throws {InvalidEnvironmentError} listing every variable that is missing or invalid. */
  static fromEnv(source: Readonly<Record<string, string | undefined>>): AppConfig {
    // An empty value in `.env` means "not set", so defaults apply to it.
    const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
    const result = envSchema.safeParse(present);

    if (!result.success) {
      throw new InvalidEnvironmentError(
        result.error.issues.map((issue) => ({
          variable: issue.path.join('.'),
          problem: issue.message,
        })),
      );
    }

    return new AppConfig(result.data);
  }
}
