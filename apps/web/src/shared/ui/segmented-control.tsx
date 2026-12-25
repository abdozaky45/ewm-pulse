import { useId } from 'react';

interface SegmentedControlProps<T extends string> {
  /** What is chosen here. Only screen readers say it. */
  label: string;
  options: readonly { readonly value: T; readonly label: string; readonly isDisabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
}

/** A choice between two or three things that fit next to each other. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();

  return (
    <fieldset className="bg-muted flex rounded-md p-0.5 text-xs font-medium">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className="cursor-pointer has-disabled:cursor-not-allowed">
          <input
            type="radio"
            name={name}
            className="peer sr-only"
            checked={option.value === value}
            disabled={option.isDisabled}
            onChange={() => {
              onChange(option.value);
            }}
          />
          <span className="text-muted-foreground peer-checked:bg-card peer-checked:text-foreground peer-focus-visible:ring-ring block rounded-sm px-2.5 py-1 peer-checked:shadow-xs peer-focus-visible:ring-2 peer-disabled:opacity-50">
            {option.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
