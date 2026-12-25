import { useSearchParams } from 'react-router';

/**
 * A choice on one page that belongs into its address, such as `?unit=PC`. Links to other pages leave it behind, unlike
 * the filters in the header. Whoever reads it must expect anything, because anybody can write an address.
 */
export function useSearchParam(
  name: string,
): readonly [value: string | null, setValue: (value: string) => void] {
  const [params, setParams] = useSearchParams();

  return [
    params.get(name),
    (value) => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.set(name, value);
        return next;
      });
    },
  ];
}
