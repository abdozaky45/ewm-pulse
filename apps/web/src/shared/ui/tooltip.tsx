import { type ComponentProps, type ReactElement, type ReactNode, useState } from 'react';
import { cn } from 'cn';
import { Tooltip as TooltipPrimitive } from 'radix-ui';

const DELAY_MS = 200;

interface TooltipProps extends Omit<ComponentProps<typeof TooltipPrimitive.Content>, 'content'> {
  content: ReactNode;
  /** What it explains. It must be able to have the focus, or nobody without a mouse learns about it. */
  children: ReactElement;
}

/** A short explanation of one thing: on hover, with the focus, and with a tap on a screen without a mouse. */
export function Tooltip({ content, children, className, ...props }: TooltipProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <TooltipPrimitive.Provider delayDuration={DELAY_MS}>
      <TooltipPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
        <TooltipPrimitive.Trigger
          asChild
          onClick={(event) => {
            // Radix closes it with a click, and ignores a touch.
            event.preventDefault();
            setIsOpen(true);
          }}
        >
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            data-slot="tooltip-content"
            sideOffset={4}
            collisionPadding={8}
            className={cn(
              'z-50 max-w-64 rounded-md border bg-card px-3 py-2 text-xs text-card-foreground shadow-md',
              className,
            )}
            {...props}
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
