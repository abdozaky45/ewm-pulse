import { useMutation } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError, type ApiErrorDetail } from '@/shared/api/api-error';
import { Form } from '@/shared/ui/form/form';
import { SubmitButton } from '@/shared/ui/form/submit-button';
import { TextField } from '@/shared/ui/form/text-field';
import { useZodForm } from '@/shared/ui/form/use-zod-form';

import { AppProviders } from './app-providers';

/** The form and the mutation cache share one decision: where an error is shown. So test both. */

const request = vi.fn<() => Promise<void>>();
const schema = z.object({ code: z.string(), warehouse: z.string() });

/** `warehouse` is one of the values, but it has no field. */
function BinForm() {
  const form = useZodForm({ schema, defaultValues: { code: '', warehouse: 'W1' } });
  const save = useMutation({ mutationFn: request });

  return (
    <Form form={form} onSubmit={() => save.mutateAsync()}>
      <TextField control={form.control} name="code" label="Code" />
      <SubmitButton>Save</SubmitButton>
    </Form>
  );
}

const codeTaken = { path: 'code', code: 'isUnique', message: 'code is taken' };
const codeTooLong = { path: 'code', code: 'maxLength', message: 'code is too long' };
const warehouseClosed = { path: 'warehouse', code: 'closed', message: 'the warehouse is closed' };

const SUMMARY = 'Some values are not valid.';

async function saveAndFailWith(...details: ApiErrorDetail[]) {
  request.mockRejectedValue(new ApiError(SUMMARY, { code: 'VALIDATION_FAILED', details }));
  render(<BinForm />, { wrapper: AppProviders });
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() => {
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
}

beforeEach(() => {
  request.mockReset();
});

afterEach(() => {
  toast.dismiss();
});

it('shows no toast when every problem is shown at a field', async () => {
  await saveAndFailWith(codeTaken, codeTooLong);

  expect(screen.getByLabelText('Code')).toHaveAccessibleDescription(
    'code is taken. code is too long',
  );
  expect(screen.queryByText(SUMMARY)).not.toBeInTheDocument();
});

it('shows a toast with the problems that have no field, and only those', async () => {
  await saveAndFailWith(codeTaken, warehouseClosed);

  expect(await screen.findByText(SUMMARY)).toBeInTheDocument();
  expect(screen.getByText('the warehouse is closed')).toBeInTheDocument();
  expect(screen.getAllByText('code is taken')).toHaveLength(1);
  expect(screen.getByLabelText('Code')).toHaveAccessibleDescription('code is taken');
});

it('shows a toast when the form was closed before the answer arrived', async () => {
  const { promise, reject } = Promise.withResolvers<undefined>();
  request.mockReturnValue(promise);
  const { rerender } = render(<BinForm />, { wrapper: AppProviders });
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  rerender(<p>Another page</p>);
  reject(new ApiError(SUMMARY, { code: 'VALIDATION_FAILED', details: [codeTaken] }));

  expect(await screen.findByText('code is taken')).toBeInTheDocument();
});

it('shows a toast when the error names no problem at all', async () => {
  await saveAndFailWith();

  expect(await screen.findByText(SUMMARY)).toBeInTheDocument();
  expect(screen.getByLabelText('Code')).toBeValid();
});
