import { z } from 'zod';

/** Where to find each kind of SAP system, unless SAP_BASE_URL says otherwise. */
const DEFAULT_BASE_URLS = {
  mock: 'http://localhost:3110',
  sandbox: 'https://sandbox.api.sap.com/s4hanacloud',
} as const;

type SapAdapter = keyof typeof DEFAULT_BASE_URLS;

/**
 * Which SAP system to read, and how to sign in. To support another kind of system, add it to
 * `DEFAULT_BASE_URLS`, here, and in `toSapConfig`. TypeScript then names the other places.
 */
export type SapConfig =
  | { readonly adapter: 'mock'; readonly baseUrl: string }
  | { readonly adapter: 'sandbox'; readonly baseUrl: string; readonly apiKey: string };

export const sapEnv = {
  SAP_ADAPTER: z.enum(Object.keys(DEFAULT_BASE_URLS) as SapAdapter[]).default('mock'),
  SAP_BASE_URL: z
    .url({ protocol: /^https?$/, error: 'must be an http(s):// URL', abort: true })
    .refine(hasOnlyAnAddress, 'must not contain a user name, a password or a query')
    .optional(),
  SAP_SANDBOX_API_KEY: z.string().optional(),
};

type SapEnv = z.infer<z.ZodObject<typeof sapEnv>>;

/** What cannot be checked by looking at one variable. */
export function checkSapEnv(env: SapEnv, context: z.RefinementCtx<SapEnv>): void {
  if (env.SAP_ADAPTER !== 'sandbox') {
    return;
  }
  if (env.SAP_SANDBOX_API_KEY === undefined) {
    context.addIssue({
      code: 'custom',
      path: ['SAP_SANDBOX_API_KEY'],
      message: 'must be set when SAP_ADAPTER is "sandbox"',
    });
  }
  if (env.SAP_BASE_URL?.startsWith('http:')) {
    context.addIssue({
      code: 'custom',
      path: ['SAP_BASE_URL'],
      message: 'must be an https:// URL for the sandbox, or empty for its usual address',
    });
  }
}

export function toSapConfig(env: SapEnv): SapConfig {
  const baseUrl = env.SAP_BASE_URL ?? DEFAULT_BASE_URLS[env.SAP_ADAPTER];
  switch (env.SAP_ADAPTER) {
    case 'mock':
      return { adapter: 'mock', baseUrl };
    case 'sandbox':
      return { adapter: 'sandbox', baseUrl, apiKey: env.SAP_SANDBOX_API_KEY ?? '' };
  }
}

function hasOnlyAnAddress(value: string): boolean {
  const { username, password, search } = new URL(value);
  return username === '' && password === '' && search === '';
}
