import { TriangleAlertIcon } from 'lucide-react';

import { Button } from './button';

interface ErrorStateProps {
  title: string;
  message: string;
  /** The request ID, when the API answered. It leads to the matching log lines. */
  requestId?: string;
  action?: { label: string; onClick: () => void };
}

/** Shown in place of content that failed, with a way out when there is one. */
export function ErrorState({ title, message, requestId, action }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm"
    >
      <TriangleAlertIcon aria-hidden className="text-critical size-6" />
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground max-w-prose">{message}</p>
      {requestId && (
        <p className="text-muted-foreground text-xs">
          Request ID: <code className="select-all">{requestId}</code>
        </p>
      )}
      {action && (
        <Button variant="outline" size="sm" className="mt-2" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
