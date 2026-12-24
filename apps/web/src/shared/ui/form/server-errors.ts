import { type FieldPath, type FieldValues, get, type UseFormReturn } from 'react-hook-form';

import type { ApiError } from '@/shared/api/api-error';

/**
 * Shows the details of an API error at the fields they are about: the API names a field the same way
 * as the form, such as `items.0.quantity`. Details about anything else go to the top of the form.
 */
export function showServerErrors<Input extends FieldValues, Output>(
  form: UseFormReturn<Input, unknown, Output>,
  error: ApiError,
): void {
  const values = form.getValues();
  const byField = Map.groupBy(error.details, ({ path }) =>
    get(values, path) === undefined ? undefined : (path as FieldPath<Input>),
  );

  for (const [field, details] of byField) {
    const message = details.map((detail) => detail.message).join('. ');
    form.setError(field ?? 'root', { type: 'server', message }, { shouldFocus: true });
  }
}
