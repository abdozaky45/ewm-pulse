import { AppError } from '../../shared/errors/app-error';

/** Why a run failed, in words that anybody may read. Only our own errors have such a message. */
export function explainFailure(error: unknown): string {
  return error instanceof AppError
    ? error.message
    : 'Something went wrong on our side. The log says more.';
}
