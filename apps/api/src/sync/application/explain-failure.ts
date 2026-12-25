import type { Logger } from '@nestjs/common';

import { AppError } from '../../shared/errors/app-error';

interface Explanation {
  readonly error: string;
  readonly errorCode: string;
}

/** Why a run failed, in words that anybody may read, and as a code. Only our own errors have such a message. */
export function explainFailure(error: unknown): Explanation {
  return error instanceof AppError
    ? { error: error.message, errorCode: error.code }
    : {
        error: 'Something went wrong on our side. The log says more.',
        errorCode: 'INTERNAL_ERROR',
      };
}

/** @param what for example `storageBins of WH01`. */
export function logFailure(logger: Logger, what: string, error: unknown): void {
  logger.warn(
    error instanceof AppError
      ? {
          msg: `Could not sync ${what}: ${error.code}`,
          diagnostics: error.diagnostics,
          err: error.cause,
        }
      : { msg: `Could not sync ${what}`, err: error },
  );
}
