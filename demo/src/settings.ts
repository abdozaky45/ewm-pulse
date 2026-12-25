import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '../..');

/**
 * Not the ports of `pnpm dev`, so that both can run at the same time. The browser tests can't: they build the web app
 * again, which the demo is serving, so Vite refuses to serve it twice.
 */
const SAP_MOCK_PORT = 3181;
const API_PORT = 3180;
export const WEB_PORT = 4180;

export const API_ADDRESS = `http://localhost:${String(API_PORT)}`;
export const WEB_ADDRESS = `http://localhost:${String(WEB_PORT)}`;
export const SAP_MOCK_ADDRESS = `http://localhost:${String(SAP_MOCK_PORT)}`;

/** The mock begins a day ago and has caught up after a minute. From then on, it goes on in real time. */
const TIME_SCALE = '1440';

const DAY_MS = 24 * 60 * 60_000;

export interface Settings {
  readonly databaseUrl: string;
  readonly redisUrl: string;
  readonly timeZone: string;
  readonly seed: number;
  readonly size: 'small' | 'medium' | 'large';
  /** How long the clock of the mock needs until it shows the present. */
  readonly catchesUpAfterMs: number;
  /** For every process of the demo. */
  readonly env: NodeJS.ProcessEnv;
}

/** Everything as in `.env`, except for what would touch other data or call SAP. */
export function readSettings(): Settings {
  // What somebody typed before the command, such as SAP_MOCK_TIME_SCALE=60. The value in .env is for `pnpm dev`.
  const timeScale = process.env.SAP_MOCK_TIME_SCALE ?? TIME_SCALE;
  for (const name of ['.env', '.env.example']) {
    const file = resolve(ROOT, name);
    if (existsSync(file)) {
      // Keeps what is there, so the example only fills the gaps.
      process.loadEnvFile(file);
    }
  }

  const databaseUrl = besides('DATABASE_URL', 'ewm_pulse_demo');
  const redisUrl = besides('REDIS_URL', '2');
  const size = process.env.SAP_MOCK_SIZE;
  return {
    databaseUrl,
    redisUrl,
    timeZone: process.env.TIME_ZONE ?? 'UTC',
    seed: Number(process.env.SAP_MOCK_SEED ?? 1),
    size: size === 'small' || size === 'large' ? size : 'medium',
    catchesUpAfterMs: Number(timeScale) > 1 ? DAY_MS / (Number(timeScale) - 1) : 0,
    env: {
      ...process.env,
      // .env says development, with which Vite would build the slower React that asks for everything twice.
      NODE_ENV: 'production',
      DATABASE_URL: databaseUrl,
      REDIS_URL: redisUrl,
      LOG_LEVEL: 'warn',
      API_HOST: 'localhost',
      API_PORT: String(API_PORT),
      VITE_API_URL: '/',
      // Whatever .env says, the demo never calls SAP, so it doesn't get the key either.
      SAP_ADAPTER: 'mock',
      SAP_BASE_URL: SAP_MOCK_ADDRESS,
      SAP_SANDBOX_API_KEY: '',
      SAP_MOCK_HOST: 'localhost',
      SAP_MOCK_PORT: String(SAP_MOCK_PORT),
      SAP_MOCK_TIME_SCALE: timeScale,
      SYNC_ENABLED: 'true',
      SYNC_MANUAL_TRIGGER_ENABLED: 'true',
      // As often as possible, so that there is something to see. A real system would not like that.
      SYNC_STORAGE_BINS_EVERY_MINUTES: '1',
      SYNC_WAREHOUSE_ORDERS_EVERY_MINUTES: '1',
      SYNC_WAREHOUSE_TASKS_EVERY_MINUTES: '1',
      SYNC_PHYSICAL_STOCK_EVERY_MINUTES: '1',
      SYNC_DELIVERY_ORDERS_EVERY_MINUTES: '1',
    },
  };
}

/** The same server as in `.env`, but another database on it. */
function besides(variable: 'DATABASE_URL' | 'REDIS_URL', database: string): string {
  const url = new URL(process.env[variable] ?? '');
  url.pathname = database;
  return url.href;
}
