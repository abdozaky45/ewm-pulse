import { AppError, type AppErrorOptions, type ErrorKind } from './app-error';

type ErrorFactory = (message?: string, options?: AppErrorOptions) => AppError;

function factory(kind: ErrorKind, defaultCode: string, defaultMessage: string): ErrorFactory {
  return (message = defaultMessage, options = {}) =>
    new AppError(kind, message, { ...options, code: options.code ?? defaultCode });
}

/**
 * The only way application code reports an expected failure:
 *
 *     throw Errors.notFound('Warehouse not found.', { diagnostics: { warehouseId } });
 *
 * The message, code and details reach the client. Diagnostics and cause are only logged.
 */
export const Errors = {
  validation: factory('validation', 'VALIDATION_FAILED', 'Some values are not valid.'),
  unauthorized: factory('unauthorized', 'UNAUTHORIZED', 'Sign in to continue.'),
  forbidden: factory('forbidden', 'FORBIDDEN', 'You are not allowed to do this.'),
  notFound: factory('notFound', 'NOT_FOUND', 'Not found.'),
  conflict: factory('conflict', 'CONFLICT', 'This conflicts with the current state.'),
  unavailable: factory('unavailable', 'UNAVAILABLE', 'Not available right now. Try again later.'),
};
