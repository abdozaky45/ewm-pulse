import { CircleCheckIcon, TriangleAlertIcon } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

import { useTheme } from '@/shared/hooks/use-theme';

/** Rendered once, by the providers. Failed mutations reach it through the mutation cache. */
export function Toaster() {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      closeButton
      icons={{
        success: <CircleCheckIcon className="text-good size-4" />,
        error: <TriangleAlertIcon className="text-critical size-4" />,
      }}
      toastOptions={{
        style: {
          background: 'var(--card)',
          color: 'var(--card-foreground)',
          borderColor: 'var(--border)',
        },
        classNames: { description: 'text-muted-foreground! whitespace-pre-line' },
      }}
    />
  );
}
