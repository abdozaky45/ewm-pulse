const DAY = 24 * 60 * 60_000;

/**
 * The time in the mock. With a scale of 1 it is the real one. With a larger one it begins a day ago and runs
 * faster until it has caught up, so that a day of work can be watched in minutes.
 *
 * It never passes the real time: no system has changes from the future, and a sync may rely on that.
 */
export function createClock(scale: number, realTime: () => number = Date.now): () => Date {
  if (scale === 1) {
    return () => new Date(realTime());
  }
  const startedAt = realTime();
  return () => {
    const now = realTime();
    return new Date(Math.min(now, startedAt - DAY + (now - startedAt) * scale));
  };
}
