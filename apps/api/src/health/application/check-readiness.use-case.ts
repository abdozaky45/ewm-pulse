import { Injectable } from '@nestjs/common';

import { Errors } from '../../shared/errors/errors';
import { DatabaseProbe } from '../ports/database-probe.port';
import { RedisProbe } from '../ports/redis-probe.port';

/** Short, because whoever asks for readiness usually gives up after a few seconds. */
export const PROBE_TIMEOUT_MS = 2_000;

export interface Readiness {
  readonly database: 'up';
  readonly redis: 'up';
}

/** Can this instance serve requests? Checks everything a request may need. */
@Injectable()
export class CheckReadinessUseCase {
  constructor(
    private readonly database: DatabaseProbe,
    private readonly redis: RedisProbe,
  ) {}

  /** @throws `unavailable`, naming every dependency that did not answer. */
  async execute(): Promise<Readiness> {
    const failures = (
      await Promise.all([
        reasonForFailure('database', this.database),
        reasonForFailure('redis', this.redis),
      ])
    ).filter((failure) => failure !== undefined);

    if (failures.length > 0) {
      throw Errors.unavailable('Not ready to serve requests.', {
        code: 'NOT_READY',
        details: failures.map(({ name }) => ({
          path: name,
          code: 'down',
          message: `${name} is not reachable`,
        })),
        diagnostics: Object.fromEntries(failures.map(({ name, reason }) => [name, reason])),
      });
    }
    return { database: 'up', redis: 'up' };
  }
}

async function reasonForFailure(
  name: string,
  probe: DatabaseProbe | RedisProbe,
): Promise<{ name: string; reason: string } | undefined> {
  const { promise: timeout, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(() => {
    reject(new Error(`No answer within ${String(PROBE_TIMEOUT_MS)} ms`));
  }, PROBE_TIMEOUT_MS);

  try {
    await Promise.race([probe.check(), timeout]);
    return undefined;
  } catch (error) {
    return { name, reason: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
  }
}
