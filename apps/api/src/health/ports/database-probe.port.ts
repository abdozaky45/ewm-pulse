export abstract class DatabaseProbe {
  /** Resolves when the database answers a query, and rejects with the reason when it does not. */
  abstract check(): Promise<void>;
}
