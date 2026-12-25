import type { SyncEntity } from '../domain/sync-run';

/**
 * Tells whoever keeps results that these are outdated: after every sync of an entity, its version is another one.
 */
export abstract class DataVersions {
  abstract renew(entity: SyncEntity): Promise<void>;

  /**
   * One text for all of these entities together, which changes when one of them does.
   *
   * @returns `undefined` when it can't be known now. Then nothing that was kept can be trusted.
   */
  abstract read(entities: readonly SyncEntity[]): Promise<string | undefined>;
}
