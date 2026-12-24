import type { SapConfig } from '../../shared/config/sap-env';
import type { SapEwmPort } from '../ports/sap-ewm.port';
import type { SapAuth } from './odata/sap-auth';
import { ODataEwmAdapter } from './odata-ewm.adapter';

/** Connects to the system that `SAP_ADAPTER` names. */
export function createSapEwmAdapter(config: SapConfig): SapEwmPort {
  return new ODataEwmAdapter({
    name: config.adapter,
    baseUrl: config.baseUrl,
    auth: authFor(config),
  });
}

function authFor(config: SapConfig): SapAuth {
  switch (config.adapter) {
    case 'mock':
      return { kind: 'none' };
    case 'sandbox':
      return { kind: 'apiKey', key: config.apiKey };
  }
}
