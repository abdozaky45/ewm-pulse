import { setTimeout as sleep } from 'node:timers/promises';

/** Repeats a check until it passes. After that time, it fails with the last error. */
export async function eventually<T>(check: () => T | Promise<T>, withinMs = 10_000): Promise<T> {
  const deadline = Date.now() + withinMs;
  for (;;) {
    try {
      return await check();
    } catch (error) {
      if (Date.now() > deadline) {
        throw error;
      }
    }
    await sleep(25);
  }
}
