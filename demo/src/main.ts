import { addStockHistory, forgetLastDemo } from './demo-data.ts';
import { binOf, checkIsFree, run, start, stopAll, waitFor } from './processes.ts';
import { API_ADDRESS, readSettings, SAP_MOCK_ADDRESS, WEB_ADDRESS, WEB_PORT } from './settings.ts';

const say = (text: string) => process.stdout.write(`\n${text}\n`);

process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);

try {
  const settings = readSettings();
  const { env } = settings;
  await Promise.all([SAP_MOCK_ADDRESS, API_ADDRESS, WEB_ADDRESS].map(checkIsFree));

  say('Starting PostgreSQL and Redis …');
  run('docker compose up --detach --wait', env);

  say('Building the application …');
  run('pnpm build', env);

  say('Creating the database of the demo …');
  await forgetLastDemo(settings);
  run('pnpm --filter api db:deploy', env);
  await addStockHistory(settings);

  say('Starting the application …');
  start('the mock', ['src/main.ts'], 'apps/sap-mock', env);
  await waitFor(SAP_MOCK_ADDRESS);
  start('the API', ['--enable-source-maps', 'dist/main.js'], 'apps/api', env);
  await waitFor(`${API_ADDRESS}/health/ready`, { untilOk: true });
  const vite = binOf('vite', 'bin/vite.js', 'apps/web');
  start(
    'the web app',
    [vite, 'preview', '--port', String(WEB_PORT), '--strictPort', '--logLevel', 'warn'],
    'apps/web',
    env,
  );
  await waitFor(WEB_ADDRESS);

  say(
    [
      `The demo is ready: ${WEB_ADDRESS}`,
      'Its warehouses begin yesterday and catch up within a minute. After that, new work appears every few minutes.',
      'Press Ctrl+C to stop it.',
    ].join('\n'),
  );
} catch (error) {
  process.stderr.write(`\n${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
  stopAll();
}
