import { describeError } from '@/shared/api/describe-error';

import { ErrorState } from './error-state';

interface QueryErrorProps {
  /** What is missing because of the error, such as "Could not load the deliveries". */
  title: string;
  error: unknown;
  onRetry: () => void;
}

/** The inline error of a query: shown where its data would be, never as a toast. */
export function QueryError({ title, error, onRetry }: QueryErrorProps) {
  return (
    <ErrorState
      title={title}
      {...describeError(error)}
      action={{ label: 'Try again', onClick: onRetry }}
    />
  );
}
