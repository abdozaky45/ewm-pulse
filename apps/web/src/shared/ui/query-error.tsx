import { describeError } from '@/shared/api/describe-error';
import { t } from '@/shared/i18n';

import { ErrorState } from './error-state';

interface QueryErrorProps {
  /** What is missing because of the error, such as "Could not load the deliveries". */
  title: string;
  error: unknown;
  onRetry: () => void;
  /** For a small card. */
  isCompact?: boolean;
}

/** The inline error of a query: shown where its data would be, never as a toast. */
export function QueryError({ title, error, onRetry, isCompact = false }: QueryErrorProps) {
  return (
    <ErrorState
      title={title}
      isCompact={isCompact}
      {...describeError(error)}
      action={{ label: t('error.tryAgain'), onClick: onRetry }}
    />
  );
}
