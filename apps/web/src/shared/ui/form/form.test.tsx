import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError, type ApiErrorDetail } from '@/shared/api/api-error';

import { Form } from './form';
import { SelectField } from './select-field';
import { SubmitButton } from './submit-button';
import { TextField } from './text-field';
import { useZodForm } from './use-zod-form';

const binSchema = z.object({
  code: z.string().min(1, 'Enter a code'),
  zone: z.enum(['A', 'B'], { error: 'Choose a zone' }).or(z.literal('')),
  capacity: z.coerce.number<string>().int().positive('Enter a number above 0'),
});

const onSubmit = vi.fn<(values: z.output<typeof binSchema>) => Promise<void>>();

function BinForm() {
  const form = useZodForm({
    schema: binSchema,
    defaultValues: { code: '', zone: '', capacity: '1' },
  });

  return (
    <Form form={form} onSubmit={onSubmit}>
      <TextField control={form.control} name="code" label="Code" description="As on the label" />
      <SelectField
        control={form.control}
        name="zone"
        label="Zone"
        placeholder="Any zone"
        options={[
          { value: 'A', label: 'Zone A' },
          { value: 'B', label: 'Zone B' },
        ]}
      />
      <TextField control={form.control} name="capacity" label="Capacity" inputMode="numeric" />
      <SubmitButton>Save</SubmitButton>
    </Form>
  );
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));

function rejection(details: ApiErrorDetail[]): ApiError {
  return new ApiError('Some values are not valid.', { code: 'VALIDATION_FAILED', details });
}

beforeEach(() => {
  onSubmit.mockReset().mockResolvedValue();
  render(<BinForm />);
});

it('submits the values as the schema returns them', async () => {
  await userEvent.type(screen.getByLabelText('Code'), 'A-01');
  await userEvent.selectOptions(screen.getByLabelText('Zone'), 'Zone B');
  await userEvent.clear(screen.getByLabelText('Capacity'));
  await userEvent.type(screen.getByLabelText('Capacity'), '40');
  await save();

  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ code: 'A-01', zone: 'B', capacity: 40 });
});

it('shows what is wrong at the field and does not submit', async () => {
  await save();

  const code = screen.getByLabelText('Code');
  expect(code).toBeInvalid();
  expect(code).toHaveAccessibleDescription('As on the label Enter a code');
  expect(code).toHaveFocus();
  expect(screen.getByLabelText('Capacity')).toBeValid();
  expect(onSubmit).not.toHaveBeenCalled();
});

it('shows every problem the API reports at its field', async () => {
  onSubmit.mockRejectedValue(
    rejection([
      { path: 'code', code: 'isUnique', message: 'code is taken' },
      { path: 'code', code: 'maxLength', message: 'code is too long' },
      { path: 'capacity', code: 'max', message: 'capacity is too high' },
    ]),
  );
  await userEvent.type(screen.getByLabelText('Code'), 'A-01');
  await save();

  expect(screen.getByLabelText('Code')).toHaveAccessibleDescription(
    /code is taken. code is too long/,
  );
  expect(screen.getByLabelText('Capacity')).toHaveAccessibleDescription('capacity is too high');
});

it('shows a problem without a field above the form, until the next attempt', async () => {
  onSubmit.mockRejectedValueOnce(
    rejection([{ path: 'warehouse', code: 'closed', message: 'the warehouse is closed' }]),
  );
  await userEvent.type(screen.getByLabelText('Code'), 'A-01');
  await save();
  expect(screen.getByRole('alert')).toHaveTextContent('the warehouse is closed');

  await save();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('cannot be submitted twice', async () => {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  onSubmit.mockReturnValue(promise);
  await userEvent.type(screen.getByLabelText('Code'), 'A-01');
  await save();

  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  resolve(undefined);
  await vi.waitFor(() => {
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
});
