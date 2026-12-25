import { cn } from 'cn';
import { TriangleAlertIcon } from 'lucide-react';

import { t } from '@/shared/i18n';

import { Button } from './button';

interface ErrorStateProps {
  title: string;
  message: string;
  /** The request ID, when the API answered. It leads to the matching log lines. */
  requestId?: string;
  action?: { label: string; onClick: () => void };
  /** For a small card: as high as its text. */
  isCompact?: boolean;
}

/** Shown in place of content that failed, with a way out when there is one. */
export function ErrorState({ title, message, requestId, action, isCompact }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col gap-2 text-sm',
        isCompact ? 'items-start' : 'min-h-40 items-center justify-center p-6 text-center',
      )}
    >
      {isCompact ? (
        <p className="flex items-center gap-1.5 font-medium">
          <TriangleAlertIcon aria-hidden className="text-critical size-4 shrink-0" />
          {title}
        </p>
      ) : (
        <>
          <TriangleAlertIcon aria-hidden className="text-critical size-6" />
          <p className="font-medium">{title}</p>
        </>
      )}
      <p className="text-muted-foreground max-w-prose">{message}</p>
      {requestId && (
        <p className="text-muted-foreground text-xs">
          {t('error.requestId')} <code className="select-all">{requestId}</code>
        </p>
      )}
      {action && (
        <Button
          variant="outline"
          size="sm"
          className={cn(!isCompact && 'mt-2')}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}
