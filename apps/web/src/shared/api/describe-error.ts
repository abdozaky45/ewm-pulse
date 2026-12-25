import { hasMessage, type MessageKey, t } from '@/shared/i18n';

import { ApiError } from './api-error';

interface ErrorDescription {
  readonly message: string;
  readonly requestId?: string;
}

type ErrorKey = Extract<MessageKey, `error.${string}`>;

/** What a code of the API means, in the language of the page. For a new code, what the API itself says about it. */
export function explainCode(code: string | null, message: string): string {
  const key = `error.${String(code)}` as ErrorKey;
  return hasMessage(key) ? t(key) : message;
}

/** What a user may read about an error. Anything but an `ApiError` is a bug, so it stays vague. */
export function describeError(error: unknown): ErrorDescription {
  if (!(error instanceof ApiError)) {
    return { message: t('error.inApp') };
  }
  return {
    message: explainCode(error.code, error.message),
    ...(error.requestId && { requestId: error.requestId }),
  };
}
