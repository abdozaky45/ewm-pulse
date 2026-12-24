/** Lets only so many requests run at once. The others wait for their turn. */
export class RequestLimit {
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly most: number) {}

  /** @param isUrgent goes before those that wait already, because somebody is looking at the screen. */
  async run<T>(request: () => Promise<T>, isUrgent = false): Promise<T> {
    if (this.running < this.most) {
      this.running += 1;
    } else {
      await new Promise<void>((resolve) => {
        this.waiting[isUrgent ? 'unshift' : 'push'](resolve);
      });
    }

    try {
      return await request();
    } finally {
      // Whoever is next takes over the place, so the number of running requests stays the same.
      const next = this.waiting.shift();
      if (next) {
        next();
      } else {
        this.running -= 1;
      }
    }
  }
}
