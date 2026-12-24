import { existsSync } from 'node:fs';
import { loadEnvFile as loadFile } from 'node:process';
import { resolve } from 'node:path';

/**
 * Loads the repository's root `.env` for local work. Variables that are already set win, and in
 * production the file is never read: the platform supplies the environment.
 *
 * @param apiRoot the `apps/api` folder.
 */
export function loadEnvFile(apiRoot: string): void {
  const path = resolve(apiRoot, '../../.env');

  if (process.env.NODE_ENV !== 'production' && existsSync(path)) {
    loadFile(path);
  }
}
