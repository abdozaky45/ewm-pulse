import type { ReactNode } from 'react';
import {
  type FieldPath,
  type FieldValues,
  FormProvider,
  type UseFormReturn,
} from 'react-hook-form';

import { ApiError } from '@/shared/api/api-error';

import { submitWithFields } from './submissions';

interface FormProps<Input extends FieldValues, Output> {
  form: UseFormReturn<Input, unknown, Output>;
  /** Return the promise of the mutation (`mutateAsync`), so the form knows when it is done. */
  onSubmit: (values: Output) => Promise<unknown>;
  children: ReactNode;
}

/** Checks the values before `onSubmit`, and shows at the fields what the API rejects after it. */
export function Form<Input extends FieldValues, Output>({
  form,
  onSubmit,
  children,
}: FormProps<Input, Output>) {
  const submitFrom = (element: HTMLFormElement) =>
    form.handleSubmit(async (values) => {
      // Asks the page, not the values: only a field on the screen can show an error.
      const hasField = (name: string): name is FieldPath<Input> =>
        element.isConnected && element.elements.namedItem(name) !== null;

      try {
        await submitWithFields(hasField, () => onSubmit(values));
      } catch (error) {
        if (!(error instanceof ApiError)) {
          throw error; // A bug. It must stay visible in the console.
        }
        // The API names a field the same way as the form, such as `items.0.quantity`. The mutation
        // cache has already shown everything else in a toast.
        for (const [path, details] of Map.groupBy(error.details, (detail) => detail.path)) {
          if (hasField(path)) {
            const message = details.map((detail) => detail.message).join('. ');
            form.setError(path, { type: 'server', message }, { shouldFocus: true });
          }
        }
      }
    });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          void submitFrom(event.currentTarget)(event);
        }}
      >
        {children}
      </form>
    </FormProvider>
  );
}
