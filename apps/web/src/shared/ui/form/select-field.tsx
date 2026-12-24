import { type Control, type FieldPath, type FieldValues, useController } from 'react-hook-form';

import { NativeSelect, NativeSelectOption } from '../native-select';
import { Field, type FieldProps } from './field';

interface SelectFieldProps<Values extends FieldValues, Output> extends FieldProps {
  control: Control<Values, unknown, Output>;
  name: FieldPath<Values>;
  options: readonly { value: string; label: string }[];
  /** Shown while nothing is selected. Its value is the empty string. */
  placeholder?: string;
}

/** One choice out of a short list. */
export function SelectField<Values extends FieldValues, Output>({
  control,
  name,
  label,
  description,
  options,
  placeholder,
}: SelectFieldProps<Values, Output>) {
  const { field, fieldState } = useController({ control, name });

  return (
    <Field label={label} description={description} error={fieldState.error?.message}>
      {(props) => (
        <NativeSelect {...field} {...props}>
          {placeholder && <NativeSelectOption value="">{placeholder}</NativeSelectOption>}
          {options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </Field>
  );
}
