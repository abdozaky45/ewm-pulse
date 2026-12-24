import startContainers from '../integration/support/global-setup';
import { isSandboxEnabled } from './is-enabled';

/** Starts the services only when there is something to test. */
export default async function setUp(): Promise<void> {
  if (isSandboxEnabled()) {
    await startContainers();
  }
}
