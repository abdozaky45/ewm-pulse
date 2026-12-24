const POLL_EVERY_MS = 10_000;
/** While something runs, its end is worth waiting for. */
const POLL_RUNNING_EVERY_MS = 2_000;

/** How long to wait for the next poll of what the sync is doing. */
export function pollInterval(isRunning = false): number {
  return isRunning ? POLL_RUNNING_EVERY_MS : POLL_EVERY_MS;
}
