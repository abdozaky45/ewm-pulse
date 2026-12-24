import type { Logger } from '@nestjs/common';

import { AppError } from '../../shared/errors/app-error';

/** Why a run failed, in words that anybody may read. Only our own errors have such a message. */
export function explainFailure(error: unknown): string {
  return error instanceof AppError
    ? error.message
    : 'Something went wrong on our side. The log says more.';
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
