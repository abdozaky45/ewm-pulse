import type { ReactNode } from 'react';
import { type FieldValues, FormProvider, type UseFormReturn } from 'react-hook-form';

import { ApiError } from '@/shared/api/api-error';

import { showServerErrors } from './server-errors';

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
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error; // A bug. It must stay visible in the console.
      }
      // The mutation cache has already shown the toast. This adds the details, where there are any.
      showServerErrors(form, error);
    }
  });
  const formError = form.formState.errors.root?.message;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {formError && (
          <p role="alert" className="text-critical-text text-sm">
            {formError}
          </p>
        )}
        {children}
      </form>
    </FormProvider>
  );
}
