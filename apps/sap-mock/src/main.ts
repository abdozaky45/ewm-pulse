import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { createClock } from './clock.ts';
import { readEnv } from './env.ts';
import { createSapMock } from './server.ts';

const envFile = resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

try {
  const env = readEnv(process.env);
  const scale = env.SAP_MOCK_TIME_SCALE;
  const mock = createSapMock({
    seed: env.SAP_MOCK_SEED,
    size: env.SAP_MOCK_SIZE,
    now: createClock(scale),
  });
  await mock.listen({ host: env.SAP_MOCK_HOST, port: env.SAP_MOCK_PORT });

  const address = `http://${env.SAP_MOCK_HOST}:${String(env.SAP_MOCK_PORT)}`;
  const data = `size ${env.SAP_MOCK_SIZE}, seed ${String(env.SAP_MOCK_SEED)}`;
  const time = scale === 1 ? '' : `, from a day ago at ${String(scale)} times the speed`;
  process.stdout.write(`SAP mock listening on ${address} (${data}${time})\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
