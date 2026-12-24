export abstract class RedisProbe {
  /** Resolves when Redis answers, and rejects with the reason when it does not. */
  abstract check(): Promise<void>;
}
