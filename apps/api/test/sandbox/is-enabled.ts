/** Without a key there is nobody to ask, and CI must not depend on a service of someone else. */
export function isSandboxEnabled({ CI, SAP_SANDBOX_API_KEY: apiKey } = process.env): boolean {
  return Boolean(apiKey) && !CI;
}
