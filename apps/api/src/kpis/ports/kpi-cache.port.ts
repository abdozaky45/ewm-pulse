/** Keeps answers for a short time. It may lose them at any moment, and never fails. */
export abstract class KpiCache {
  /** @returns `undefined` when there is none. */
  abstract find<T extends object>(key: string): Promise<T | undefined>;
  /** Dates stay dates. Everything else must survive JSON. */
  abstract keep(key: string, answer: object): Promise<void>;
}
