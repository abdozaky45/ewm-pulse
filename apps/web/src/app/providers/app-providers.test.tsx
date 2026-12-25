import { useMutation, useQuery } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ApiError, NETWORK_ERROR } from '@/shared/api/api-error';

import { AppProviders } from './app-providers';

const request = vi.fn<() => Promise<string>>();

function Query() {
  const { error } = useQuery({ queryKey: ['sample'], queryFn: request });
  return error && <p>Inline: {error.message}</p>;
}

/** Uses the mutation twice and handles its error as well: three chances for a second toast. */
function Mutation() {
  const options = { mutationKey: ['sample'], mutationFn: request };
  const first = useMutation({ ...options, onError: () => undefined });
  useMutation(options);
  return (
    <button
      onClick={() => {
        first.mutate(undefined, { onError: () => undefined });
      }}
    >
      Save
    </button>
  );
}

beforeEach(() => {
  request.mockReset();
});

afterEach(() => {
  toast.dismiss();
  vi.useRealTimers();
});

it('shows a failed mutation in exactly one toast, with its request ID', async () => {
  request.mockRejectedValue(
    new ApiError('That bin is taken.', { code: 'CONFLICT', status: 409, requestId: 'request-1' }),
  );
  render(<Mutation />, { wrapper: AppProviders });

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(await screen.findAllByText('This conflicts with the current state.')).toHaveLength(1);
  expect(screen.getByText('Request ID: request-1')).toBeInTheDocument();
  expect(request).toHaveBeenCalledTimes(1);
});

it('does not reveal the message of an unexpected error', async () => {
  request.mockRejectedValue(new TypeError('x is not a function'));
  render(<Mutation />, { wrapper: AppProviders });

  await userEvent.click(screen.getByRole('button', { name: 'Save' }));

  expect(await screen.findByText('Something went wrong in the app.')).toBeInTheDocument();
});

it.each([
  ['a rejected request once', { code: 'NOT_FOUND', status: 404 }, 1],
  ['a server error three times', { code: 'INTERNAL_ERROR', status: 500 }, 3],
  ['a network error three times', { code: NETWORK_ERROR }, 3],
])('sends %s and leaves the error to the component', async (_, options, attempts) => {
  request.mockRejectedValue(new ApiError('It failed.', options));
  vi.useFakeTimers();
  render(<Query />, { wrapper: AppProviders });

  await act(() => vi.advanceTimersByTimeAsync(60_000));

  expect(screen.getByText('Inline: It failed.')).toBeInTheDocument();
  expect(request).toHaveBeenCalledTimes(attempts);
  expect(screen.queryByText('It failed.')).not.toBeInTheDocument();
});
