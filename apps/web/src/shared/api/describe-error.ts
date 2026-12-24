import { ApiError } from './api-error';

interface ErrorDescription {
  readonly message: string;
  readonly requestId?: string;
}

/** What a user may read about an error. Anything but an `ApiError` is a bug, so it stays vague. */
export function describeError(error: unknown): ErrorDescription {
  if (!(error instanceof ApiError)) {
    return { message: 'Something went wrong in the app.' };
  }
  return {
    message: error.message,
    ...(error.requestId && { requestId: error.requestId }),
  };
}
