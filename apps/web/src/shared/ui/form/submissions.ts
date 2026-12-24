import type { ApiError, ApiErrorDetail } from '@/shared/api/api-error';

/** Says whether a form has a field with this name on the screen. */
type HasField = (name: string) => boolean;

/** The forms that are waiting for an answer from the API. */
const submitting = new Set<HasField>();

/** Runs a submission. Until it ends, `detailsWithoutField` knows about the fields of the form. */
export async function submitWithFields(
  hasField: HasField,
  submit: () => Promise<unknown>,
): Promise<void> {
  submitting.add(hasField);
  try {
    await submit();
  } finally {
    submitting.delete(hasField);
  }
}

/**
 * The problems that no form will show at a field. The mutation cache asks this to decide about the
 * toast. It hears of an error before the form does, so it can't look at what the form has shown.
 */
export function detailsWithoutField(error: ApiError): ApiErrorDetail[] {
  return error.details.filter(({ path }) => ![...submitting].some((hasField) => hasField(path)));
}
