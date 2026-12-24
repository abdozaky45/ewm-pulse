import { zodResolver } from '@hookform/resolvers/zod';
import { type DefaultValues, type FieldValues, useForm } from 'react-hook-form';
import type { z } from 'zod';

interface Options<Input extends FieldValues, Output> {
  schema: z.ZodType<Output, Input>;
  /** One for every field, so that no field starts out as `undefined`. */
  defaultValues: NoInfer<Input>;
}

/** A form that is checked by a zod schema. Its submit handler receives what the schema returns. */
export function useZodForm<Input extends FieldValues, Output>({
  schema,
  defaultValues,
}: Options<Input, Output>) {
  return useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues as DefaultValues<Input>,
  });
}
