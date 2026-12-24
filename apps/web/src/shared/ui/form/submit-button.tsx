import type { ReactNode } from 'react';
import { useFormState } from 'react-hook-form';

import { Button } from '../button';

/** Submits the `Form` around it, once: it is disabled until the request has finished. */
export function SubmitButton({ children }: { children: ReactNode }) {
  const { isSubmitting } = useFormState();

  return (
    <Button type="submit" disabled={isSubmitting}>
      {children}
    </Button>
  );
}
