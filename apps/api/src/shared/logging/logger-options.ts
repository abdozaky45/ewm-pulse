import type { Options } from 'pino-http';

import type { AppConfig } from '../config/app-config';

/** Removed from a log entry wherever they appear in its first three levels. */
const SECRET_KEYS = [
  'accessToken',
  'apiKey',
  'authorization',
  'connectionString',
  'cookie',
  'password',
  'refreshToken',
  'secret',
  'token',
  '["set-cookie"]',
  '["x-api-key"]',
];

const redactedPaths = SECRET_KEYS.flatMap((key) => {
  const property = key.startsWith('[') ? key : `.${key}`;
  return [key, `*${property}`, `*.*${property}`];
});

/** A query string can hold search terms, tokens or personal data, so it is never logged. */
export function withoutQuery(url: string): string {
  return url.split('?', 1)[0] ?? '';
}

/** One JSON object per line. `pnpm dev` formats it for reading; the API itself always logs JSON. */
export function createLoggerOptions(config: Pick<AppConfig, 'logLevel'>): Options {
  return {
    level: config.logLevel,
    redact: { paths: redactedPaths, censor: '[redacted]' },

    // Application logs carry only the request ID; the line written when a request ends has the rest.
    quietReqLogger: true,
    customAttributeKeys: { reqId: 'requestId' },
    serializers: {
      // Listing what to log, instead of what to hide, keeps every header and body out.
      req: (request: { method: string; url: string }) => ({
        method: request.method,
        path: withoutQuery(request.url),
      }),
      res: (response: { statusCode: number }) => ({ statusCode: response.statusCode }),
    },

    customLogLevel: (_request, response, error) => {
      if (error || response.statusCode >= 500) {
        return 'error';
      }
      return response.statusCode >= 400 ? 'warn' : 'info';
    },
    // The exception filter logs the real error. pino-http would add a made-up one with a stack.
    customErrorObject: (_request, _response, _error, entry: object) => ({
      ...entry,
      err: undefined,
    }),
  };
}
