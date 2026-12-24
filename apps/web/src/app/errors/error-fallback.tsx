import type { FallbackProps } from 'react-error-boundary';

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
        title="This page could not be loaded"
        message="Check your connection. If a new version was just released, reloading gets it."
        action={{ label: 'Reload', onClick: reloadPage }}
      />
    );
  }

  return (
    <ErrorState
      title="Something went wrong"
      message="An unexpected error stopped this part of the app."
      action={{ label: 'Try again', onClick: resetErrorBoundary }}
    />
  );
}
