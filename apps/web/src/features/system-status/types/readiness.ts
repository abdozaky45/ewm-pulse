import type { Schemas } from '@ewm-pulse/contracts';

/** Something the API needs to serve requests. */
export type Dependency = keyof Schemas['ReadinessDto'];

export interface Readiness {
  readonly state: 'healthy' | 'degraded';
  readonly down: readonly Dependency[];
}
