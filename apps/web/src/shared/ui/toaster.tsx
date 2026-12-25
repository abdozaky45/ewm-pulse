import { CircleCheckIcon, TriangleAlertIcon } from 'lucide-react';
import { Toaster as Sonner } from 'sonner';

import { useLanguage } from '@/shared/hooks/use-language';
import { useTheme } from '@/shared/hooks/use-theme';
import { t } from '@/shared/i18n';

/** Rendered once, by the providers. Failed mutations reach it through the mutation cache. */
export function Toaster() {
  const { theme } = useTheme();
  const { direction } = useLanguage();

  return (
    <Sonner
      theme={theme}
      dir={direction}
      position={direction === 'rtl' ? 'bottom-left' : 'bottom-right'}
      containerAriaLabel={t('app.notifications')}
      closeButton
      icons={{
        success: <CircleCheckIcon className="text-good size-4" />,
        error: <TriangleAlertIcon className="text-critical size-4" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: t('app.close'),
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
