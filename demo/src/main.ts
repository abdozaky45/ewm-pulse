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
  const isCaughtUpAt = Date.now() + settings.catchesUpAfterMs;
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
      'Its warehouses begin yesterday, and until they have caught up, most numbers look odd.',
      'Press Ctrl+C to stop it.',
    ].join('\n'),
  );

  // Doesn't keep the demo alive. Only its parts do.
  setTimeout(() => void showThePresent(), isCaughtUpAt - Date.now()).unref();
} catch (error) {
  process.stderr.write(`\n${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
  stopAll();
}

/** Syncs once more when the mock has caught up. Otherwise the last hours would be missing for up to a minute. */
async function showThePresent(): Promise<void> {
  try {
    await fetch(`${API_ADDRESS}/api/v1/sync/trigger`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch {
    // The API syncs every minute anyway.
  }
  say('The warehouses have caught up. From now on, new work appears every few minutes.');
}
