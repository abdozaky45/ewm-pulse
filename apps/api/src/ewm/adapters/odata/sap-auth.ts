/** How to sign in to an SAP system. Real systems use `basic`, with a user made for this purpose. */
export type SapAuth =
  | { readonly kind: 'none' }
  | { readonly kind: 'apiKey'; readonly key: string }
  | { readonly kind: 'basic'; readonly username: string; readonly password: string };

export function authHeaders(auth: SapAuth): Readonly<Record<string, string>> {
  switch (auth.kind) {
    case 'none':
      return {};
    case 'apiKey':
      return { APIKey: auth.key };
    case 'basic': {
      const credentials = Buffer.from(`${auth.username}:${auth.password}`).toString('base64');
      return { Authorization: `Basic ${credentials}` };
    }
  }
}
