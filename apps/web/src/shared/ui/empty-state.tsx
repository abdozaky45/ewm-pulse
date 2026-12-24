import { InboxIcon } from 'lucide-react';

/** Shown in place of content when there is nothing to show, which is not an error. */
export function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-muted-foreground flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm">
      <InboxIcon aria-hidden className="size-6" />
      <p>{message}</p>
    </div>
  );
}
