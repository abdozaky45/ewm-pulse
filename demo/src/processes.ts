import { type ChildProcess, execSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

import { ROOT } from './settings.ts';

const STARTS_WITHIN_MS = 60_000;

const running = new Map<string, ChildProcess>();
let isStopping = false;

/** Runs a command to its end, and shows what it says. */
export function run(command: string, env: NodeJS.ProcessEnv): void {
  execSync(command, { cwd: ROOT, env, stdio: 'inherit' });
}

/**
 * Starts a part of the application. With Node itself and not with pnpm, so that stopping the process stops the
 * application, and not only what has started it.
 */
export function start(name: string, args: string[], cwd: string, env: NodeJS.ProcessEnv): void {
  const child = spawn(process.execPath, args, {
    cwd: resolve(ROOT, cwd),
    env,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  running.set(name, child);
  child.on('exit', () => {
    running.delete(name);
    if (!isStopping) {
      process.stderr.write(`The demo ends, because ${name} has stopped.\n`);
      process.exitCode = 1;
      stopAll();
    }
  });
}

export function stopAll(): void {
  isStopping = true;
  for (const child of running.values()) {
    child.kill();
  }
}

/** The file behind a command of a package, such as `vite`. */
export function binOf(packageName: string, bin: string, cwd: string): string {
  const require = createRequire(resolve(ROOT, cwd, 'package.json'));
  return resolve(require.resolve(`${packageName}/package.json`), '..', bin);
}

/** Waits until something answers there, or until it says that it is ready. */
export async function waitFor(url: string, { untilOk = false } = {}): Promise<void> {
  const deadline = Date.now() + STARTS_WITHIN_MS;
  while (!(await answers(url, untilOk))) {
    if (isStopping || Date.now() > deadline) {
      throw new Error(`${url} does not answer.`);
    }
    await new Promise((done) => setTimeout(done, 250));
  }
}

async function answers(url: string, untilOk: boolean): Promise<boolean> {
  try {
    const { ok } = await fetch(url);
    return ok || !untilOk;
  } catch {
    return false;
  }
}

/** Two demos would share one database, and something else on a port would get our requests. */
export async function checkIsFree(url: string): Promise<void> {
  if (await answers(url, false)) {
    throw new Error(`Something already listens on ${url}. Is there another demo running?`);
  }
}
