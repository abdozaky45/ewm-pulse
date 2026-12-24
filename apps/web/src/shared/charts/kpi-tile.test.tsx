import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { KpiTile } from './kpi-tile';

const onRetry = vi.fn();

it('shows the label and the value in short form', () => {
  render(<KpiTile label="Tasks confirmed" value={12_940} onRetry={onRetry} />);

  expect(screen.getByRole('heading', { name: 'Tasks confirmed' })).toBeInTheDocument();
  expect(screen.getByText('12.9K')).toBeInTheDocument();
});

it('shows zero as a value, not as missing', () => {
  render(<KpiTile label="Late deliveries" value={0} onRetry={onRetry} />);

  expect(screen.getByText('0')).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it.each([
  { change: 0.042, goodWhen: 'up', text: '+4.2%', color: 'text-good-text' },
  { change: 0.042, goodWhen: 'down', text: '+4.2%', color: 'text-critical-text' },
  { change: -0.1, goodWhen: 'down', text: '-10%', color: 'text-good-text' },
  { change: -0.1, goodWhen: 'up', text: '-10%', color: 'text-critical-text' },
] as const)('colours $text by whether $goodWhen is good', ({ change, goodWhen, text, color }) => {
  const trend = { change, goodWhen, period: 'vs yesterday' };
  render(<KpiTile label="Open tasks" value={10} trend={trend} onRetry={onRetry} />);

  expect(screen.getByText(text)).toHaveClass(color);
  expect(screen.getByText('vs yesterday')).toBeInTheDocument();
});

it('leaves an unchanged value neutral', () => {
  const trend = { change: 0, goodWhen: 'up', period: 'vs yesterday' } as const;
  render(<KpiTile label="Open tasks" value={10} trend={trend} onRetry={onRetry} />);

  expect(screen.getByText('0%')).not.toHaveClass('text-good-text');
  expect(screen.getByText('0%')).not.toHaveClass('text-critical-text');
});

it('shows a placeholder until the value arrives', () => {
  render(<KpiTile label="Open tasks" value={undefined} onRetry={onRetry} />);

  expect(screen.getByRole('status', { name: 'Loading Open tasks' })).toBeInTheDocument();
});

it('shows an error with a retry', async () => {
  render(<KpiTile label="Open tasks" value={3} error={new Error('x')} onRetry={onRetry} />);

  expect(screen.queryByText('3')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
