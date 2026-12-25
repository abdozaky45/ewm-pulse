import type { FallbackProps } from 'react-error-boundary';

import { t } from '@/shared/i18n';
import { ErrorState } from '@/shared/ui/error-state';

import { PageLoadError } from '../router/lazy-page';

function reloadPage(): void {
  window.location.reload();
}

export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  if (error instanceof PageLoadError) {
    // The browser remembers a failed import, so rendering again would fail again.
    return (
      <ErrorState
        title={t('loadFailed.title')}
        message={t('loadFailed.message')}
        action={{ label: t('loadFailed.reload'), onClick: reloadPage }}
      />
    );
  }

  return (
    <ErrorState
      title={t('crash.title')}
      message={t('crash.message')}
      action={{ label: t('error.tryAgain'), onClick: resetErrorBoundary }}
    />
  );
}
