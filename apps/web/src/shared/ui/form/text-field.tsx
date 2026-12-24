import type { ComponentProps } from 'react';
import { type Control, type FieldPath, type FieldValues, useController } from 'react-hook-form';

import { Input } from '../input';
import { Field, type FieldProps } from './field';

interface TextFieldProps<Values extends FieldValues, Output>
  extends
    FieldProps,
    Pick<ComponentProps<'input'>, 'type' | 'placeholder' | 'autoComplete' | 'inputMode'> {
  control: Control<Values, unknown, Output>;
  name: FieldPath<Values>;
}

/** A single line of text. Numbers arrive as text too: use `z.coerce.number()` in the schema. */
export function TextField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  description,
  ...input
}: TextFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });

  return (
    <Field label={label} description={description} error={fieldState.error?.message}>
      {(props) => <Input {...input} {...field} {...props} />}
    </Field>
  );
}
