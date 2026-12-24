import { type ReactNode, useId } from 'react';

import { Label } from '../label';

export interface FieldProps {
  label: string;
  description?: string;
}

interface ControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface Props extends FieldProps {
  error: string | undefined;
  /** Renders the input. The props connect it to its label, its description and its error. */
  children: (control: ControlProps) => ReactNode;
}

/** The parts every field shares. Use it to build a new kind of field, not directly in a form. */
export function Field({ label, description, error, children }: Props) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy = [description && descriptionId, error && errorId].filter(Boolean).join(' ');

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children({
        id,
        'aria-invalid': error !== undefined,
        'aria-describedby': describedBy || undefined,
      })}
      {description && (
        <p id={descriptionId} className="text-muted-foreground text-xs">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-critical-text text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
