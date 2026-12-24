import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';

const API_ROOT = resolve(__dirname, '../../..');

declare global {
  /** Jest gives setup and teardown no other way to share something. */
  var integrationContainers: (StartedPostgreSqlContainer | StartedRedisContainer)[] | undefined;
}

/** Starts the services once for all tests, creates the tables, and tells the tests where they are. */
export default async function setUp(): Promise<void> {
  const [postgres, redis] = await Promise.all([
    new PostgreSqlContainer(composeImage('postgres')).start(),
    new RedisContainer(composeImage('redis')).start(),
  ]);
  globalThis.integrationContainers = [postgres, redis];

  process.env.DATABASE_URL = postgres.getConnectionUri();
  process.env.REDIS_URL = redis.getConnectionUrl();

  // As in production. The variables above win over a .env file.
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: API_ROOT,
    env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: 'true' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

/** Reads the image from docker-compose.yml, so development and tests use the same version. */
function composeImage(name: string): string {
  const compose = readFileSync(resolve(API_ROOT, '../../docker-compose.yml'), 'utf8');
  const image = new RegExp(`image: (${name}:\\S+)`).exec(compose)?.[1];
  if (!image) {
    throw new Error(`docker-compose.yml has no ${name} image`);
  }
  return image;
}
