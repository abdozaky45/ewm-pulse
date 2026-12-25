import { cn } from 'cn';
import type { LucideIcon } from 'lucide-react';

interface BadgeProps {
  icon: LucideIcon;
  /** For the icon only. The text always has the colour of text. */
  iconClassName?: string;
  label: string;
  /** Says more, for a mouse. Whatever is important belongs in the label. */
  title?: string;
}

/** A state in one or two words, never by colour alone. */
export function Badge({ icon: Icon, iconClassName, label, title }: BadgeProps) {
  return (
    <span
      title={title}
      className="text-foreground inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
    >
      <Icon aria-hidden className={cn('size-3.5 shrink-0', iconClassName)} />
      {label}
    </span>
  );
}
